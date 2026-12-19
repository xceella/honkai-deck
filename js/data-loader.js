export const REVISION = '03907e798b46f9eb109a1f882055cdf49ce3d374';
export const RELEASE = 28;
const DATA_BASES = [
  'https://raw.githubusercontent.com/Mar-7th/StarRailRes/' + REVISION + '/',
  'https://cdn.jsdelivr.net/gh/Mar-7th/StarRailRes@' + REVISION + '/'
];
export function getAssetUrl(relativePath, fallback = false) {
  if (!relativePath) return '';
  const clean = String(relativePath).replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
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
  // Somente respostas válidas, indexadas pelo SHA integral. A conta permanece no localStorage.
  const key = DATA_BASES[0] + relativePath;
  const cache = globalThis.caches && await caches.open('honkai-deck-sr-' + REVISION).catch(() => null);
  const cached = await cache?.match(key);
  if (cached) return cached.json();
  let lastErr;
  for (const base of DATA_BASES) {
    try {
      const result = await fetchWithTimeout(base + relativePath, 20000);
      if (cache) await cache.put(key,Response.json(result)).catch(() => undefined);
      return result;
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error(relativePath + ' — ' + lastErr?.message);
}

export async function loadLocalJson(path) {
  const res = await fetch(path + '?v=' + RELEASE, { cache: 'no-cache' });
  if (!res.ok) throw new Error('Falha ao ler ' + path + ' (' + res.status + ')');
  return res.json();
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
