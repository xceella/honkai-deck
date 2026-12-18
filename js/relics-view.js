import { getAssetUrl, loadLocalJson, loadStarRailResJson } from './data-loader.js';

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

export function createRelicsController({ getAccount }) {
  let allSets = [];
  let relicRules = {};
  let activeType = 'cavern'; // 'cavern' | 'planar'
  let sortNewestFirst = true;
  let searchQuery = '';

  const gridEl = document.getElementById('relics-grid');
  const statusEl = document.getElementById('relics-status');
  const countCavernEl = document.getElementById('count-cavern');
  const countPlanarEl = document.getElementById('count-planar');
  const searchInput = document.getElementById('relic-search-input');
  const sortBtn = document.getElementById('btn-sort-relics');
  const sortLabel = document.getElementById('sort-relics-label');

  const drawerEl = document.getElementById('relic-drawer');
  const backdropEl = document.getElementById('drawer-backdrop');
  const drawerIconEl = document.getElementById('drawer-set-icon');
  const drawerTypeEl = document.getElementById('drawer-set-type');
  const drawerTitleEl = document.getElementById('drawer-title');
  const drawerBodyEl = document.getElementById('drawer-body');
  const closeDrawerBtn = document.getElementById('btn-close-drawer');

  function setStatus(message = '', isError = false) {
    if (!message) {
      statusEl.hidden = true;
      return;
    }
    statusEl.hidden = false;
    statusEl.textContent = message;
    statusEl.classList.toggle('is-error', isError);
  }

  function renderSkeletons() {
    gridEl.innerHTML = Array.from({ length: 8 }, () => '<div class="skeleton-card"></div>').join('');
  }

  function countVaultPiecesForSet(setId) {
    const account = getAccount();
    if (!account || !Array.isArray(account.relicVault)) return 0;
    return account.relicVault.filter((p) => String(p.setId) === String(setId)).length;
  }

  function buildNormalizedSets(setsObj, relicsObj) {
    // Agrupa peças por set_id deduplicando pelo slot (preferindo raridade mais alta)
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
      const searchable = normalizeText(
        [rawSet.name, ...descList, ...pieces.map((p) => p.name)].join(' ')
      );

      list.push({
        id: String(rawSet.id),
        numericId,
        name: rawSet.name,
        icon: rawSet.icon || '',
        type: isPlanar ? 'planar' : 'cavern',
        desc: descList,
        pieces,
        searchable
      });
    }

    return list;
  }

  function render() {
    const cavernTotal = allSets.filter((s) => s.type === 'cavern').length;
    const planarTotal = allSets.filter((s) => s.type === 'planar').length;
    countCavernEl.textContent = cavernTotal;
    countPlanarEl.textContent = planarTotal;

    const query = normalizeText(searchQuery.trim());
    const filtered = allSets
      .filter((s) => s.type === activeType)
      .filter((s) => !query || s.searchable.includes(query))
      .sort((a, b) => (sortNewestFirst ? b.numericId - a.numericId : a.numericId - b.numericId));

    if (!filtered.length) {
      gridEl.innerHTML = '';
      setStatus(
        query
          ? `Nenhum conjunto encontrado para "${searchQuery}".`
          : 'Nenhum conjunto disponível nesta categoria.'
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
              `<img class="relic-piece-mini" src="${getAssetUrl(p.icon)}" data-fallback="${getAssetUrl(p.icon, true)}" alt="${escapeHtml(p.name)}" title="${escapeHtml(p.slotLabel + ': ' + p.name)}" loading="lazy" />`
          )
          .join('');

        const effectsHtml = set.desc
          .map((d, idx) => {
            const label = idx === 0 ? '2p' : '4p';
            return `
              <div class="effect-line">
                <span class="effect-tag">${label}</span>
                <span>${highlightEffectText(d)}</span>
              </div>
            `;
          })
          .join('');

        return `
          <button class="relic-card" type="button" data-set-id="${set.id}">
            <div class="relic-card-top">
              <div class="relic-set-thumb">
                <img src="${getAssetUrl(set.icon)}" data-fallback="${getAssetUrl(set.icon, true)}" alt="" loading="lazy" />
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

    // Fallback automático de imagem caso o CDN falhe
    gridEl.querySelectorAll('img[data-fallback]').forEach((img) => {
      img.addEventListener(
        'error',
        () => {
          if (img.dataset.fallback && img.src !== img.dataset.fallback) {
            img.src = img.dataset.fallback;
          }
        },
        { once: true }
      );
    });
  }

  function openDrawer(setId) {
    const set = allSets.find((s) => s.id === String(setId));
    if (!set) return;

    const rule = relicRules[set.id];
    const vaultPieces = (getAccount().relicVault || []).filter((p) => String(p.setId) === set.id);

    drawerIconEl.src = getAssetUrl(set.icon);
    drawerIconEl.onerror = () => {
      drawerIconEl.src = getAssetUrl(set.icon, true);
    };
    drawerTypeEl.textContent = set.type === 'planar' ? 'Ornamento Plano (2p)' : 'Conjunto de Relíquias (4p)';
    drawerTitleEl.textContent = set.name;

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
            Efeito padrão lido automaticamente do catálogo oficial. Regras condicionais extras podem ser adicionadas em <code>data/relic_rules.json</code>.
          </p>
        </div>
      `;

    const vaultHtml = vaultPieces.length
      ? `<div class="drawer-box"><p class="muted" style="margin:0;">${vaultPieces.length} peça(s) registrada(s) no seu cofre.</p></div>`
      : `
        <div class="drawer-box">
          <p class="muted" style="margin:0;">
            Nenhuma peça deste conjunto no seu cofre ainda. Quando importarmos seu Scanner JSON ou cadastrarmos builds, suas peças aparecerão listadas aqui.
          </p>
        </div>
      `;

    drawerBodyEl.innerHTML = `
      <div>
        <h3 class="drawer-section-title">Efeitos Oficiais</h3>
        <div class="drawer-box">${effectsHtml}</div>
      </div>

      <div>
        <h3 class="drawer-section-title">Peças do Conjunto</h3>
        <div class="pieces-detail-grid">${piecesHtml}</div>
      </div>

      <div>
        <h3 class="drawer-section-title">Regras do Motor (Cérebro)</h3>
        ${ruleHtml}
      </div>

      <div>
        <h3 class="drawer-section-title">Seu Cofre (${vaultPieces.length})</h3>
        ${vaultHtml}
      </div>
    `;

    backdropEl.hidden = false;
    drawerEl.classList.add('is-open');
    drawerEl.setAttribute('aria-hidden', 'false');
  }

  function closeDrawer() {
    drawerEl.classList.remove('is-open');
    drawerEl.setAttribute('aria-hidden', 'true');
    backdropEl.hidden = true;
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

  sortBtn.addEventListener('click', () => {
    sortNewestFirst = !sortNewestFirst;
    sortLabel.textContent = sortNewestFirst ? 'Mais recentes' : 'Ordem clássica';
    render();
  });

  gridEl.addEventListener('click', (e) => {
    const card = e.target.closest('.relic-card');
    if (card) openDrawer(card.dataset.setId);
  });

  closeDrawerBtn.addEventListener('click', closeDrawer);
  backdropEl.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawer();
  });

  async function load({ forceRefresh = false } = {}) {
    renderSkeletons();
    setStatus('Carregando catálogo oficial em PT-BR do StarRailRes...');
    try {
      const [setsObj, relicsObj, rulesObj] = await Promise.all([
        loadStarRailResJson('index_new/pt/relic_sets.json', { forceRefresh }),
        loadStarRailResJson('index_new/pt/relics.json', { forceRefresh }),
        loadLocalJson('./data/relic_rules.json').catch(() => ({ sets: {} }))
      ]);

      relicRules = rulesObj.sets || {};
      allSets = buildNormalizedSets(setsObj, relicsObj);
      render();
      return { totalSets: allSets.length };
    } catch (err) {
      gridEl.innerHTML = '';
      setStatus(`Não foi possível carregar o StarRailRes agora (${err.message}). Verifique sua conexão e tente atualizar o cache.`, true);
      return { totalSets: 0 };
    }
  }

  return { load, render };
}
