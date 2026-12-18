const DATA_BASES = [
  'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/',
  'https://cdn.jsdelivr.net/gh/Mar-7th/StarRailRes@master/'
];

const COMPACT_CACHE_PREFIX = 'honkai_deck_norm_v3_';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 5; // 5 dias
const memoryCompactCache = new Map();

(function cleanupLegacyCache() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('honkai_deck_cache_v1_'))
      .forEach((k) => localStorage.removeItem(k));
  } catch (_) {}
})();

export function getAssetUrl(relativePath, fallback = false) {
  if (!relativePath) return '';
  const clean = relativePath.replace(/^\/+/, '');
  return (fallback ? DATA_BASES[1] : DATA_BASES[0]) + clean;
}

export function bindImageFallbacks(root = document) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  root.querySelectorAll('img[data-fallback]:not([data-fb-bound])').forEach((img) => {
    img.dataset.fbBound = '1';
    img.addEventListener('error', () => {
      if (!img.dataset.fbTried && img.dataset.fallback && img.src !== img.dataset.fallback) {
        img.dataset.fbTried = '1';
        img.src = img.dataset.fallback;
      } else {
        img.style.visibility = 'hidden';
      }
    });
  });
}

async function fetchWithTimeout(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchCatalogJson(relativePath) {
  let lastErr;
  for (const base of DATA_BASES) {
    try {
      return await fetchWithTimeout(base + relativePath, 12000);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Tempo limite excedido ao baixar os dados.');
}

export function readCompactCache(key) {
  if (memoryCompactCache.has(key)) return memoryCompactCache.get(key);
  try {
    const raw = localStorage.getItem(COMPACT_CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Date.now() - parsed.ts < CACHE_TTL_MS && parsed.data) {
      memoryCompactCache.set(key, parsed.data);
      return parsed.data;
    }
  } catch (_) {}
  return null;
}

export function writeCompactCache(key, data) {
  memoryCompactCache.set(key, data);
  try {
    localStorage.setItem(COMPACT_CACHE_PREFIX + key, JSON.stringify({ ts: Date.now(), data }));
  } catch (_) {}
}

export async function loadLocalJson(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Falha ao ler ${path} (${res.status})`);
  return res.json();
}

export function clearCatalogCache() {
  memoryCompactCache.clear();
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(COMPACT_CACHE_PREFIX) || k.startsWith('honkai_deck_cache_'))
      .forEach((k) => localStorage.removeItem(k));
  } catch (_) {}
}

export function loadAccountData() {
  try {
    const raw = localStorage.getItem('honkai_deck_account_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        version: 1,
        updatedAt: null,
        uid: '',
        relicVault: [],
        characters: {},
        cones: {},
        teams: [],
        goals: [],
        ...parsed
      };
    }
  } catch (_) {}
  return {
    version: 1,
    updatedAt: null,
    uid: '',
    relicVault: [],
    characters: {},
    cones: {},
    teams: [],
    goals: []
  };
}

export function saveAccountData(account) {
  account.updatedAt = new Date().toISOString();
  localStorage.setItem('honkai_deck_account_v1', JSON.stringify(account));
}
