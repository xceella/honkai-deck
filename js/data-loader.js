const STARRAILRES_BASES = [
  'https://cdn.jsdelivr.net/gh/Mar-7th/StarRailRes@master/',
  'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/'
];

const CACHE_PREFIX = 'honkai_deck_cache_v1_';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 3; // 3 dias

export function getAssetUrl(relativePath, fallback = false) {
  if (!relativePath) return '';
  const clean = relativePath.replace(/^\/+/, '');
  return (fallback ? STARRAILRES_BASES[1] : STARRAILRES_BASES[0]) + clean;
}

async function fetchJsonWithFallback(relativePath) {
  let lastErr;
  for (const base of STARRAILRES_BASES) {
    try {
      const res = await fetch(base + relativePath, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error(`Falha ao carregar ${relativePath}`);
}

export async function loadStarRailResJson(relativePath, { forceRefresh = false } = {}) {
  const cacheKey = CACHE_PREFIX + relativePath;
  if (!forceRefresh) {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Date.now() - parsed.ts < CACHE_TTL_MS && parsed.data) {
          return parsed.data;
        }
      }
    } catch (_) {
      // Ignora cache corrompido
    }
  }

  const data = await fetchJsonWithFallback(relativePath);
  try {
    localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data }));
  } catch (_) {
    // Se localStorage estiver cheio, segue em memória
  }
  return data;
}

export async function loadLocalJson(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Falha ao ler ${path} (${res.status})`);
  return res.json();
}

export function clearCatalogCache() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(CACHE_PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}

export function loadAccountData() {
  try {
    const raw = localStorage.getItem('honkai_deck_account_v1');
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return {
    version: 1,
    updatedAt: null,
    uid: '',
    relicVault: [], // [{ id, setId, slot, mainStat, level, subs: [] }]
    characters: {},
    cones: {},
    goals: []
  };
}

export function saveAccountData(account) {
  account.updatedAt = new Date().toISOString();
  localStorage.setItem('honkai_deck_account_v1', JSON.stringify(account));
}
