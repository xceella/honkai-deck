import { initStarfield } from './starfield.js';
import {
  clearCatalogCache,
  loadAccountData,
  loadLocalJson,
  saveAccountData
} from './data-loader.js';
import { createRelicsController } from './relics-view.js';

let account = loadAccountData();
const relicsController = createRelicsController({ getAccount: () => account });

function switchTab(tabName) {
  const valid = ['planner', 'roster', 'cones', 'relics'].includes(tabName) ? tabName : 'relics';
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.tab === valid);
  });
  document.querySelectorAll('.tab-view').forEach((sec) => {
    sec.classList.toggle('is-active', sec.id === `view-${valid}`);
  });
  if (window.location.hash !== `#${valid}`) {
    history.replaceState(null, '', `#${valid}`);
  }
}

function setupModals() {
  const syncModal = document.getElementById('modal-sync');
  const goalsModal = document.getElementById('modal-goals');

  document.getElementById('btn-open-sync')?.addEventListener('click', () => {
    syncModal.hidden = false;
  });

  document.getElementById('btn-open-goals')?.addEventListener('click', () => {
    goalsModal.hidden = false;
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.closeModal);
      if (target) target.hidden = true;
    });
  });

  [syncModal, goalsModal].forEach((overlay) => {
    overlay?.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.hidden = true;
    });
  });

  document.getElementById('btn-refresh-catalog')?.addEventListener('click', async () => {
    clearCatalogCache();
    syncModal.hidden = true;
    await relicsController.load({ forceRefresh: true });
  });

  document.getElementById('btn-export-account')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(account, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'honkai-deck-my-account.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('input-import-account')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      account = { ...account, ...parsed };
      saveAccountData(account);
      relicsController.render();
      syncModal.hidden = true;
    } catch (err) {
      alert(`Arquivo JSON inválido: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  });
}

async function bootstrap() {
  initStarfield();
  setupModals();

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-tab-link]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      switchTab(link.dataset.tabLink);
    });
  });

  const initialHash = window.location.hash.replace('#', '');
  switchTab(initialHash || 'relics');

  // Carrega manifesto local do cérebro
  try {
    const manifest = await loadLocalJson('./data/manifest.json');
    const verEl = document.getElementById('app-version-label');
    const metaEl = document.getElementById('sync-catalog-meta');
    if (verEl && manifest.catalogVersion) verEl.textContent = `v${manifest.catalogVersion}`;
    if (metaEl) {
      metaEl.textContent = `Versão ${manifest.catalogVersion} • Fonte: ${manifest.source} (PT-BR)`;
    }
  } catch (_) {}

  await relicsController.load();

  // Registra Service Worker para PWA instalável
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

bootstrap();
