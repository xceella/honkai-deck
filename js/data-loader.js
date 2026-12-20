export const REVISION = '03907e798b46f9eb109a1f882055cdf49ce3d374';
export const RELEASE = 31;
export const CONTRACT = 5;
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

export async function loadLocalJson(path, digest) {
  const res = await fetch(path + '?v=' + RELEASE, { cache: 'no-cache' });
  if (!res.ok) throw new Error('Falha ao ler ' + path + ' (' + res.status + ')');
  if (!digest) return res.json();
  const bytes = await res.arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256',bytes);
  const actual = Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  if (actual !== digest) throw new Error('Hash divergente em ' + path);
  return JSON.parse(new TextDecoder().decode(bytes));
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
