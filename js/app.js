import { initStarfield } from './starfield.js';
import {
  bindImageFallbacks,
  clearCatalogCache,
  loadAccountData,
  loadLocalJson,
  saveAccountData
} from './data-loader.js';
import { createRelicsController } from './relics-view.js';
import { createConesController } from './cones-view.js';
import { createRosterController } from './roster-view.js';
import { createPlannerController } from './planner-view.js';

let account = loadAccountData();

const drawerEl = document.getElementById('detail-drawer');
const backdropEl = document.getElementById('drawer-backdrop');
const drawerIconEl = document.getElementById('drawer-icon');
const drawerEyebrowEl = document.getElementById('drawer-eyebrow');
const drawerTitleEl = document.getElementById('drawer-title');
const drawerBodyEl = document.getElementById('drawer-body');
const closeDrawerBtn = document.getElementById('btn-close-drawer');

function openDrawer({ icon, iconFallback, eyebrow, title, bodyHtml, onMounted }) {
  drawerIconEl.style.visibility = 'visible';
  drawerIconEl.src = icon || '';
  drawerIconEl.onerror = () => {
    if (iconFallback && drawerIconEl.src !== iconFallback) {
      drawerIconEl.src = iconFallback;
    } else {
      drawerIconEl.style.visibility = 'hidden';
    }
  };
  drawerEyebrowEl.textContent = eyebrow || 'Detalhes';
  drawerTitleEl.textContent = title || '';
  drawerBodyEl.innerHTML = bodyHtml || '';
  bindImageFallbacks(drawerBodyEl);

  backdropEl.hidden = false;
  drawerEl.classList.add('is-open');
  drawerEl.setAttribute('aria-hidden', 'false');

  if (typeof onMounted === 'function') {
    onMounted(drawerBodyEl);
  }
}

function closeDrawer() {
  drawerEl.classList.remove('is-open');
  drawerEl.setAttribute('aria-hidden', 'true');
  backdropEl.hidden = true;
}

closeDrawerBtn?.addEventListener('click', closeDrawer);
backdropEl?.addEventListener('click', closeDrawer);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeDrawer();
});

function persistAccount() {
  saveAccountData(account);
}

const relicsController = createRelicsController({
  getAccount: () => account,
  openDrawer
});

const conesController = createConesController({
  getAccount: () => account,
  persistAccount,
  openDrawer
});

const rosterController = createRosterController({
  getAccount: () => account,
  persistAccount,
  openDrawer,
  getConeById: (id) => conesController.getConeById(id),
  openConeById: (id) => conesController.openConeById(id)
});

const plannerController = createPlannerController({
  getAccount: () => account,
  persistAccount,
  openDrawer,
  closeDrawer,
  ensureCatalogsLoaded: async () => {
    await Promise.all([
      relicsController.load(),
      conesController.load(),
      rosterController.load()
    ]);
  }
});

function switchTab(tabName) {
  const valid = ['planner', 'roster', 'cones', 'relics'].includes(tabName) ? tabName : 'planner';
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.tab === valid);
  });
  document.querySelectorAll('.tab-view').forEach((sec) => {
    sec.classList.toggle('is-active', sec.id === `view-${valid}`);
  });
  if (window.location.hash !== `#${valid}`) {
    history.replaceState(null, '', `#${valid}`);
  }

  if (valid === 'planner') plannerController.load();
  if (valid === 'cones') conesController.load();
  if (valid === 'roster') rosterController.load();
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
    if (conesController.isLoaded()) await conesController.load({ forceRefresh: true });
    if (rosterController.isLoaded()) await rosterController.load({ forceRefresh: true });
    if (plannerController.isLoaded()) await plannerController.load({ forceRefresh: true });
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
      persistAccount();
      relicsController.render();
      if (conesController.isLoaded()) conesController.render();
      if (rosterController.isLoaded()) rosterController.render();
      if (plannerController.isLoaded()) plannerController.render();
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
  switchTab(initialHash || 'planner');

  try {
    const manifest = await loadLocalJson('./data/manifest.json');
    const verEl = document.getElementById('app-version-label');
    const metaEl = document.getElementById('sync-catalog-meta');
    if (verEl && manifest.catalogVersion) verEl.textContent = `v${manifest.catalogVersion}`;
    if (metaEl) {
      metaEl.textContent = `Catálogo v${manifest.catalogVersion} • Português (BR)`;
    }
  } catch (_) {}

  await relicsController.load();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

bootstrap();
