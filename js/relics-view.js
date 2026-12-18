import {
  fetchCatalogJson,
  getAssetUrl,
  loadLocalJson,
  readCompactCache,
  writeCompactCache
} from './data-loader.js';

const SLOT_ORDER = ['HEAD', 'HAND', 'BODY', 'FOOT', 'NECK', 'OBJECT'];
const SLOT_LABELS_PT = {
  HEAD: 'Cabeça',
  HAND: 'Mãos',
  BODY: 'Corpo',
  FOOT: 'Pés',
  NECK: 'Esfera Plana',
  OBJECT: 'Corda de Ligação'
};

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function highlightEffectText(text = '') {
  const safe = escapeHtml(text);
  return safe.replace(/(\d+(?:[.,]\d+)?%?)/g, '<span class="hl-num">$1</span>');
}

function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function createRelicsController({ getAccount, openDrawer }) {
  let allSets = [];
  let relicRules = {};
  let activeType = 'cavern';
  let sortMode = 'newest'; // 'newest' | 'classic' | 'name'
  let scopeFilter = 'all'; // 'all' | 'motor' | 'vault'
  let searchQuery = '';
  let loadPromise = null;

  const gridEl = document.getElementById('relics-grid');
  const statusEl = document.getElementById('relics-status');
  const countCavernEl = document.getElementById('count-cavern');
  const countPlanarEl = document.getElementById('count-planar');
  const searchInput = document.getElementById('relic-search-input');

  const filterBtn = document.getElementById('btn-relic-filters');
  const filterPanel = document.getElementById('relic-filter-panel');
  const filterBadge = document.getElementById('relic-filter-badge');
  const activeChipsEl = document.getElementById('relic-active-chips');

  function setStatus(message = '', isError = false, showRetry = false) {
    if (!message) {
      statusEl.hidden = true;
      statusEl.innerHTML = '';
      return;
    }
    statusEl.hidden = false;
    statusEl.classList.toggle('is-error', isError);
    statusEl.innerHTML = `
      <span>${escapeHtml(message)}</span>
      ${showRetry ? '<button class="btn-chip" id="btn-retry-relics" type="button">Tentar novamente</button>' : ''}
    `;
    statusEl.querySelector('#btn-retry-relics')?.addEventListener('click', () => {
      load({ forceRefresh: true });
    });
  }

  function renderSkeletons() {
    gridEl.innerHTML = Array.from({ length: 6 }, () => '<div class="skeleton-card"></div>').join('');
  }

  function countVaultPiecesForSet(setId) {
    const account = getAccount();
    if (!account || !Array.isArray(account.relicVault)) return 0;
    return account.relicVault.filter((p) => String(p.setId) === String(setId)).length;
  }

  function buildNormalizedSets(setsObj, relicsObj) {
    const piecesBySet = new Map();
    for (const relic of Object.values(relicsObj || {})) {
      if (!relic || !relic.set_id || !relic.type) continue;
      const sid = String(relic.set_id);
      if (!piecesBySet.has(sid)) piecesBySet.set(sid, new Map());
      const slotMap = piecesBySet.get(sid);
      const existing = slotMap.get(relic.type);
      if (!existing || (relic.rarity || 0) >= (existing.rarity || 0)) {
        slotMap.set(relic.type, relic);
      }
    }

    const list = [];
    for (const rawSet of Object.values(setsObj || {})) {
      if (!rawSet || !rawSet.id || !rawSet.name) continue;
      const numericId = Number(rawSet.id);
      const isPlanar = numericId >= 300 || (Array.isArray(rawSet.desc) && rawSet.desc.length === 1);
      const slotMap = piecesBySet.get(String(rawSet.id)) || new Map();
      const pieces = SLOT_ORDER
        .filter((slot) => slotMap.has(slot))
        .map((slot) => {
          const p = slotMap.get(slot);
          return {
            slot,
            slotLabel: SLOT_LABELS_PT[slot] || slot,
            name: p.name || SLOT_LABELS_PT[slot],
            icon: p.icon || ''
          };
        });

      const descList = Array.isArray(rawSet.desc) ? rawSet.desc.filter(Boolean) : [];
      list.push({
        id: String(rawSet.id),
        numericId,
        name: rawSet.name,
        icon: rawSet.icon || '',
        type: isPlanar ? 'planar' : 'cavern',
        desc: descList,
        pieces
      });
    }
    return list;
  }

  function enrichSearchable(list) {
    return list.map((s) => ({
      ...s,
      searchable: normalizeText([s.name, ...s.desc, ...s.pieces.map((p) => p.name)].join(' '))
    }));
  }

  function syncFilterUI() {
    filterPanel.querySelectorAll('[data-relic-sort]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.relicSort === sortMode);
    });
    filterPanel.querySelectorAll('[data-relic-scope]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.relicScope === scopeFilter);
    });

    const chips = [];
    if (sortMode !== 'newest') {
      const label = sortMode === 'classic' ? 'Ordem: Clássica' : 'Ordem: A–Z';
      chips.push({ key: 'sort', label });
    }
    if (scopeFilter !== 'all') {
      const label = scopeFilter === 'motor' ? 'Com regra no motor' : 'No meu cofre';
      chips.push({ key: 'scope', label });
    }

    filterBadge.hidden = chips.length === 0;
    filterBadge.textContent = String(chips.length);
    filterBtn.classList.toggle('is-active', chips.length > 0 || !filterPanel.hidden);

    if (!chips.length) {
      activeChipsEl.hidden = true;
      activeChipsEl.innerHTML = '';
    } else {
      activeChipsEl.hidden = false;
      activeChipsEl.innerHTML = chips
        .map((c) => `<button class="active-chip" data-clear-relic-chip="${c.key}" type="button">${escapeHtml(c.label)} &times;</button>`)
        .join('');
    }
  }

  function render() {
    syncFilterUI();
    const cavernTotal = allSets.filter((s) => s.type === 'cavern').length;
    const planarTotal = allSets.filter((s) => s.type === 'planar').length;
    countCavernEl.textContent = cavernTotal;
    countPlanarEl.textContent = planarTotal;

    const query = normalizeText(searchQuery.trim());
    const filtered = allSets
      .filter((s) => s.type === activeType)
      .filter((s) => {
        if (scopeFilter === 'motor') return Boolean(relicRules[s.id]);
        if (scopeFilter === 'vault') return countVaultPiecesForSet(s.id) > 0;
        return true;
      })
      .filter((s) => !query || s.searchable.includes(query))
      .sort((a, b) => {
        if (sortMode === 'name') return a.name.localeCompare(b.name, 'pt-BR');
        if (sortMode === 'classic') return a.numericId - b.numericId;
        return b.numericId - a.numericId;
      });

    if (!filtered.length) {
      gridEl.innerHTML = '';
      setStatus(
        query
          ? `Nenhum conjunto encontrado para "${searchQuery}".`
          : 'Nenhum conjunto encontrado com os filtros selecionados.'
      );
      return;
    }

    setStatus('');
    gridEl.innerHTML = filtered
      .map((set) => {
        const vaultCount = countVaultPiecesForSet(set.id);
        const hasRule = Boolean(relicRules[set.id]);
        const kindLabel = set.type === 'planar' ? 'Ornamento Plano' : 'Conjunto de Relíquias';

        const piecesHtml = set.pieces
          .map(
            (p) =>
              `<img class="relic-piece-mini" src="${getAssetUrl(p.icon)}" data-fallback="${getAssetUrl(p.icon, true)}" alt="${escapeHtml(p.name)}" title="${escapeHtml(p.slotLabel + ': ' + p.name)}" loading="lazy" decoding="async" />`
          )
          .join('');

        const effectsHtml = set.desc
          .map((d, idx) => `
            <div class="effect-line">
              <span class="effect-tag">${idx === 0 ? '2p' : '4p'}</span>
              <span>${highlightEffectText(d)}</span>
            </div>
          `)
          .join('');

        return `
          <button class="relic-card" type="button" data-set-id="${set.id}">
            <div class="relic-card-top">
              <div class="relic-set-thumb">
                <img src="${getAssetUrl(set.icon)}" data-fallback="${getAssetUrl(set.icon, true)}" alt="" loading="lazy" decoding="async" />
              </div>
              <div class="relic-header-meta">
                <div class="relic-meta-row">
                  <span class="relic-kind-label">${kindLabel}</span>
                  <div class="relic-badges">
                    ${hasRule ? '<span class="badge-brain" title="Regra condicional mapeada no motor">Motor</span>' : ''}
                    <span class="badge-vault ${vaultCount > 0 ? 'has-items' : ''}">${vaultCount} ${vaultCount === 1 ? 'peça' : 'peças'}</span>
                  </div>
                </div>
                <h2 class="relic-name">${escapeHtml(set.name)}</h2>
                <div class="relic-pieces-strip">${piecesHtml}</div>
              </div>
            </div>
            <div class="relic-effects">${effectsHtml}</div>
          </button>
        `;
      })
      .join('');

    gridEl.querySelectorAll('img[data-fallback]').forEach((img) => {
      img.addEventListener(
        'error',
        () => {
          if (img.dataset.fallback && img.src !== img.dataset.fallback) img.src = img.dataset.fallback;
        },
        { once: true }
      );
    });
  }

  function showSetDrawer(setId) {
    const set = allSets.find((s) => s.id === String(setId));
    if (!set) return;

    const rule = relicRules[set.id];
    const vaultPieces = (getAccount().relicVault || []).filter((p) => String(p.setId) === set.id);

    const effectsHtml = set.desc
      .map(
        (d, idx) => `
          <div class="effect-line" style="margin-bottom: ${idx === 0 && set.desc.length > 1 ? '10px' : '0'};">
            <span class="effect-tag">${idx === 0 ? '2p' : '4p'}</span>
            <span>${highlightEffectText(d)}</span>
          </div>
        `
      )
      .join('');

    const piecesHtml = set.pieces
      .map(
        (p) => `
          <div class="piece-detail-card">
            <img src="${getAssetUrl(p.icon)}" alt="" loading="lazy" />
            <div>
              <span class="piece-slot-label">${escapeHtml(p.slotLabel)}</span>
              <span class="piece-name-label">${escapeHtml(p.name)}</span>
            </div>
          </div>
        `
      )
      .join('');

    const ruleHtml = rule
      ? `
        <div class="drawer-box">
          <div class="rule-chip-list">
            ${(rule.tags || []).map((t) => `<span class="rule-chip">${escapeHtml(t)}</span>`).join('')}
          </div>
          <p class="rule-note">${escapeHtml(rule.engineNote || '')}</p>
        </div>
      `
      : `
        <div class="drawer-box">
          <p class="muted" style="margin:0;">
            Efeito padrão carregado no catálogo. Regras condicionais extras ficam registradas no motor de combate.
          </p>
        </div>
      `;

    const vaultHtml = vaultPieces.length
      ? `<div class="drawer-box"><p class="muted" style="margin:0;">${vaultPieces.length} peça(s) registrada(s) no seu cofre.</p></div>`
      : `
        <div class="drawer-box">
          <p class="muted" style="margin:0;">
            Nenhuma peça deste conjunto no seu cofre ainda. Quando importarmos seu Scanner JSON ou cadastrarmos builds, suas peças aparecerão aqui.
          </p>
        </div>
      `;

    openDrawer({
      icon: getAssetUrl(set.icon),
      iconFallback: getAssetUrl(set.icon, true),
      eyebrow: set.type === 'planar' ? 'Ornamento Plano (2p)' : 'Conjunto de Relíquias (4p)',
      title: set.name,
      bodyHtml: `
        <div>
          <h3 class="drawer-section-title">Efeitos do Conjunto</h3>
          <div class="drawer-box">${effectsHtml}</div>
        </div>
        <div>
          <h3 class="drawer-section-title">Peças do Conjunto</h3>
          <div class="pieces-detail-grid">${piecesHtml}</div>
        </div>
        <div>
          <h3 class="drawer-section-title">Regras do Motor</h3>
          ${ruleHtml}
        </div>
        <div>
          <h3 class="drawer-section-title">Seu Cofre (${vaultPieces.length})</h3>
          ${vaultHtml}
        </div>
      `
    });
  }

  function closeFilterPanel() {
    filterPanel.hidden = true;
    filterBtn.setAttribute('aria-expanded', 'false');
    syncFilterUI();
  }

  // Eventos de UI
  document.querySelectorAll('[data-relic-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeType = btn.dataset.relicType;
      document.querySelectorAll('[data-relic-type]').forEach((b) => {
        const active = b.dataset.relicType === activeType;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      render();
    });
  });

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    render();
  });

  filterBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = filterPanel.hidden;
    filterPanel.hidden = !willOpen;
    filterBtn.setAttribute('aria-expanded', String(willOpen));
    syncFilterUI();
  });

  filterPanel.addEventListener('click', (e) => {
    e.stopPropagation();
    const sortOpt = e.target.closest('[data-relic-sort]');
    if (sortOpt) {
      sortMode = sortOpt.dataset.relicSort;
      render();
      return;
    }
    const scopeOpt = e.target.closest('[data-relic-scope]');
    if (scopeOpt) {
      scopeFilter = scopeOpt.dataset.relicScope;
      render();
    }
  });

  document.getElementById('btn-relic-filters-reset')?.addEventListener('click', () => {
    sortMode = 'newest';
    scopeFilter = 'all';
    render();
  });

  document.getElementById('btn-relic-filters-close')?.addEventListener('click', closeFilterPanel);

  activeChipsEl.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-clear-relic-chip]');
    if (!chip) return;
    if (chip.dataset.clearRelicChip === 'sort') sortMode = 'newest';
    if (chip.dataset.clearRelicChip === 'scope') scopeFilter = 'all';
    render();
  });

  document.addEventListener('click', (e) => {
    if (!filterPanel.hidden && !filterPanel.contains(e.target) && !filterBtn.contains(e.target)) {
      closeFilterPanel();
    }
  });

  gridEl.addEventListener('click', (e) => {
    const card = e.target.closest('.relic-card');
    if (card) showSetDrawer(card.dataset.setId);
  });

  async function load({ forceRefresh = false } = {}) {
    if (loadPromise && !forceRefresh) return loadPromise;

    loadPromise = (async () => {
      const rulesPromise = loadLocalJson('./data/relic_rules.json').catch(() => ({ sets: {} }));

      if (!forceRefresh) {
        const cached = readCompactCache('relics');
        if (cached && Array.isArray(cached) && cached.length) {
          const rulesObj = await rulesPromise;
          relicRules = rulesObj.sets || {};
          allSets = enrichSearchable(cached);
          render();
          return { totalSets: allSets.length };
        }
      }

      renderSkeletons();
      setStatus('Carregando catálogo de Relíquias e Ornamentos...');
      try {
        const [setsObj, relicsObj, rulesObj] = await Promise.all([
          fetchCatalogJson('index_new/pt/relic_sets.json'),
          fetchCatalogJson('index_new/pt/relics.json'),
          rulesPromise
        ]);

        relicRules = rulesObj.sets || {};
        const compact = buildNormalizedSets(setsObj, relicsObj);
        writeCompactCache('relics', compact);
        allSets = enrichSearchable(compact);
        render();
        return { totalSets: allSets.length };
      } catch (err) {
        gridEl.innerHTML = '';
        setStatus(`Não foi possível carregar os conjuntos agora (${err.message}).`, true, true);
        return { totalSets: 0 };
      } finally {
        loadPromise = null;
      }
    })();

    return loadPromise;
  }

  return { load, render };
}
