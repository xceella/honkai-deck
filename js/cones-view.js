import {
  fetchCatalogJson,
  getAssetUrl,
  loadLocalJson,
  readCompactCache,
  writeCompactCache
} from './data-loader.js';

const PAGE_SIZE = 36;

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function formatConeDesc(template = '', params = [], rankIndex = 0) {
  const safe = escapeHtml(template).replace(/\\n|\n/g, '<br>');
  const row = Array.isArray(params?.[rankIndex]) ? params[rankIndex] : [];

  return safe.replace(/#(\d+)\[(i|f\d+)\](%?)/g, (_match, idxStr, fmt, pct) => {
    const rawVal = row[Number(idxStr) - 1];
    if (typeof rawVal !== 'number') return _match;

    const scaled = pct === '%' ? rawVal * 100 : rawVal;
    let formatted;
    if (fmt === 'i') {
      formatted = String(Math.round(scaled));
    } else {
      const decimals = Number(fmt.slice(1)) || 1;
      formatted = Number(scaled.toFixed(decimals)).toString().replace('.', ',');
    }
    return `<span class="hl-num">${formatted}${pct}</span>`;
  });
}

function computeLevel80Stats(promoEntry) {
  const values = promoEntry?.values;
  if (!Array.isArray(values) || !values.length) return { hp: 0, atk: 0, def: 0 };
  const maxAsc = values[values.length - 1];
  const calc = (stat) => (stat ? Math.floor((stat.base || 0) + (stat.step || 0) * 79) : 0);
  return {
    hp: calc(maxAsc.hp),
    atk: calc(maxAsc.atk),
    def: calc(maxAsc.def)
  };
}

export function createConesController({ getAccount, persistAccount, openDrawer }) {
  let allCones = [];
  let pathsMap = new Map();
  let coneRules = {};
  let loaded = false;
  let loadPromise = null;

  let activeRarity = 'all';
  let activePath = 'all';
  let ownedFilter = 'all'; // 'all' | 'owned'
  let sortMode = 'rarity'; // 'rarity' | 'newest' | 'name'
  let searchQuery = '';

  let currentFiltered = [];
  let renderedCount = 0;
  let searchDebounce = null;

  const gridEl = document.getElementById('cones-grid');
  const statusEl = document.getElementById('cones-status');
  const pathFiltersEl = document.getElementById('cone-path-filters');
  const searchInput = document.getElementById('cone-search-input');
  const resultCountEl = document.getElementById('cones-result-count');
  const loadMoreWrap = document.getElementById('cones-load-more-wrap');
  const loadMoreBtn = document.getElementById('btn-cones-load-more');

  const filterBtn = document.getElementById('btn-cone-filters');
  const filterPanel = document.getElementById('cone-filter-panel');
  const filterBadge = document.getElementById('cone-filter-badge');
  const activeChipsEl = document.getElementById('cone-active-chips');

  const countAllEl = document.getElementById('count-cones-all');
  const count5El = document.getElementById('count-cones-5');
  const count4El = document.getElementById('count-cones-4');
  const count3El = document.getElementById('count-cones-3');
  const countOwnedEl = document.getElementById('count-cones-owned');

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
      ${showRetry ? '<button class="btn-chip" id="btn-retry-cones" type="button">Tentar novamente</button>' : ''}
    `;
    statusEl.querySelector('#btn-retry-cones')?.addEventListener('click', () => {
      load({ forceRefresh: true });
    });
  }

  function renderSkeletons() {
    gridEl.innerHTML = Array.from({ length: 9 }, () => '<div class="skeleton-card"></div>').join('');
  }

  function getOwnedEntry(coneId) {
    const account = getAccount();
    return account?.cones?.[String(coneId)] || null;
  }

  function setOwnedEntry(coneId, data) {
    const account = getAccount();
    if (!account.cones || typeof account.cones !== 'object') account.cones = {};
    if (!data || !data.owned) {
      delete account.cones[String(coneId)];
    } else {
      account.cones[String(coneId)] = {
        owned: true,
        superimpose: Math.min(5, Math.max(1, Number(data.superimpose) || 1)),
        copies: Math.max(1, Number(data.copies) || 1),
        note: String(data.note || '').trim()
      };
    }
    persistAccount();
    render();
  }

  function buildPathFilterOptions() {
    const usedPathIds = new Set(allCones.map((c) => c.path));
    const orderedPaths = [...pathsMap.values()].filter((p) => usedPathIds.has(p.id));

    pathFiltersEl.innerHTML = [
      `<button class="filter-opt ${activePath === 'all' ? 'is-active' : ''}" data-cone-path="all" type="button">Todos</button>`,
      ...orderedPaths.map(
        (p) => `
          <button class="filter-opt ${activePath === p.id ? 'is-active' : ''}" data-cone-path="${escapeHtml(p.id)}" type="button">
            ${p.icon ? `<img src="${getAssetUrl(p.icon)}" data-fallback="${getAssetUrl(p.icon, true)}" alt="" loading="lazy" />` : ''}
            <span>${escapeHtml(p.name)}</span>
          </button>
        `
      )
    ].join('');

    pathFiltersEl.querySelectorAll('img[data-fallback]').forEach((img) => {
      img.addEventListener(
        'error',
        () => {
          if (img.dataset.fallback && img.src !== img.dataset.fallback) img.src = img.dataset.fallback;
        },
        { once: true }
      );
    });
  }

  function syncFilterUI() {
    filterPanel.querySelectorAll('[data-cone-rarity]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.coneRarity === activeRarity);
    });
    filterPanel.querySelectorAll('[data-cone-path]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.conePath === activePath);
    });
    filterPanel.querySelectorAll('[data-cone-owned]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.coneOwned === ownedFilter);
    });
    filterPanel.querySelectorAll('[data-cone-sort]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.coneSort === sortMode);
    });

    const chips = [];
    if (activeRarity !== 'all') chips.push({ key: 'rarity', label: `Raridade: ${activeRarity}★` });
    if (activePath !== 'all') {
      const pName = pathsMap.get(activePath)?.name || activePath;
      chips.push({ key: 'path', label: `Caminho: ${pName}` });
    }
    if (ownedFilter === 'owned') chips.push({ key: 'owned', label: 'Apenas minha conta' });
    if (sortMode !== 'rarity') {
      const label = sortMode === 'newest' ? 'Ordem: Mais recentes' : 'Ordem: A–Z';
      chips.push({ key: 'sort', label });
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
        .map((c) => `<button class="active-chip" data-clear-cone-chip="${c.key}" type="button">${escapeHtml(c.label)} &times;</button>`)
        .join('');
    }
  }

  function buildConeCardHtml(cone, ownedCones) {
    const pathObj = pathsMap.get(cone.path);
    const owned = ownedCones[cone.id];
    const hasRule = Boolean(coneRules[cone.id]);
    const stars = '★'.repeat(cone.rarity);

    return `
      <button class="cone-card rarity-${cone.rarity}" type="button" data-cone-id="${cone.id}">
        <div class="cone-thumb">
          <img src="${getAssetUrl(cone.icon)}" data-fallback="${getAssetUrl(cone.icon, true)}" alt="" loading="lazy" decoding="async" />
        </div>
        <div class="cone-info">
          <div>
            <div class="cone-meta-top">
              <span class="cone-path-tag">
                ${pathObj?.icon ? `<img src="${getAssetUrl(pathObj.icon)}" alt="" loading="lazy" decoding="async" />` : ''}
                <span>${escapeHtml(pathObj?.name || cone.path)}</span>
              </span>
              <div class="relic-badges">
                ${hasRule ? '<span class="badge-brain">Motor</span>' : ''}
                ${
                  owned?.owned
                    ? `<span class="badge-vault has-items">S${owned.superimpose}${owned.copies > 1 ? ` ×${owned.copies}` : ''}</span>`
                    : `<span class="star-${cone.rarity}" style="font-size:0.72rem;letter-spacing:1px;">${stars}</span>`
                }
              </div>
            </div>
            <h2 class="cone-name">${escapeHtml(cone.name)}</h2>
            <div class="cone-skill-name">${escapeHtml(cone.skillName || 'Habilidade passiva')}</div>
          </div>
          <div class="cone-stats-row">
            <span>PV <strong>${cone.stats80.hp}</strong></span>
            <span>ATQ <strong>${cone.stats80.atk}</strong></span>
            <span>DEF <strong>${cone.stats80.def}</strong></span>
          </div>
        </div>
      </button>
    `;
  }

  function appendNextChunk() {
    const ownedCones = getAccount()?.cones || {};
    const slice = currentFiltered.slice(renderedCount, renderedCount + PAGE_SIZE);
    if (!slice.length) {
      loadMoreWrap.hidden = true;
      return;
    }

    const fragmentHtml = slice.map((c) => buildConeCardHtml(c, ownedCones)).join('');
    gridEl.insertAdjacentHTML('beforeend', fragmentHtml);
    renderedCount += slice.length;

    gridEl.querySelectorAll('img[data-fallback]:not([data-bound])').forEach((img) => {
      img.dataset.bound = '1';
      img.addEventListener(
        'error',
        () => {
          if (img.dataset.fallback && img.src !== img.dataset.fallback) img.src = img.dataset.fallback;
        },
        { once: true }
      );
    });

    const remaining = currentFiltered.length - renderedCount;
    if (remaining > 0) {
      loadMoreWrap.hidden = false;
      loadMoreBtn.textContent = `Carregar mais cones (${remaining} restantes)`;
    } else {
      loadMoreWrap.hidden = true;
    }
  }

  function render() {
    syncFilterUI();
    if (!loaded) return;

    const ownedCones = getAccount()?.cones || {};
    const ownedCount = Object.values(ownedCones).filter((c) => c?.owned).length;
    countAllEl.textContent = allCones.length;
    count5El.textContent = allCones.filter((c) => c.rarity === 5).length;
    count4El.textContent = allCones.filter((c) => c.rarity === 4).length;
    count3El.textContent = allCones.filter((c) => c.rarity === 3).length;
    countOwnedEl.textContent = ownedCount;

    const query = normalizeText(searchQuery.trim());
    currentFiltered = allCones
      .filter((c) => activeRarity === 'all' || c.rarity === Number(activeRarity))
      .filter((c) => activePath === 'all' || c.path === activePath)
      .filter((c) => ownedFilter === 'all' || Boolean(ownedCones[c.id]?.owned))
      .filter((c) => !query || c.searchable.includes(query))
      .sort((a, b) => {
        if (sortMode === 'name') return a.name.localeCompare(b.name, 'pt-BR');
        if (sortMode === 'newest') return b.numericId - a.numericId;
        if (b.rarity !== a.rarity) return b.rarity - a.rarity;
        return b.numericId - a.numericId;
      });

    resultCountEl.textContent = `${currentFiltered.length} ${currentFiltered.length === 1 ? 'cone' : 'cones'}`;
    gridEl.innerHTML = '';
    renderedCount = 0;

    if (!currentFiltered.length) {
      loadMoreWrap.hidden = true;
      setStatus(
        ownedFilter === 'owned' && ownedCount === 0
          ? 'Você ainda não marcou nenhum Cone de Luz na sua conta. Clique em qualquer cone para registrar.'
          : 'Nenhum Cone de Luz encontrado com os filtros atuais.'
      );
      return;
    }

    setStatus('');
    appendNextChunk();
  }

  function showConeDrawer(coneId) {
    const cone = allCones.find((c) => c.id === String(coneId));
    if (!cone) return;

    const pathObj = pathsMap.get(cone.path);
    const rule = coneRules[cone.id];
    const owned = getOwnedEntry(cone.id);
    let previewRank = (owned?.superimpose || 1) - 1;

    const renderBody = () => {
      const currentOwned = getOwnedEntry(cone.id);
      const isOwned = Boolean(currentOwned?.owned);
      const ownedRank = currentOwned?.superimpose || 1;
      const ownedCopies = currentOwned?.copies || 1;
      const ownedNote = currentOwned?.note || '';

      const sButtons = [1, 2, 3, 4, 5]
        .map(
          (s) =>
            `<button class="s-btn ${previewRank === s - 1 ? 'is-active' : ''}" data-preview-s="${s}" type="button">S${s}</button>`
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
              Atributos Nv. 80 e passiva S1–S5 carregados no catálogo. Regras de buff dinâmico na Bancada ficam registradas no motor.
            </p>
          </div>
        `;

      const bodyHtml = `
        <div class="cone-drawer-hero">
          <img class="cone-drawer-art" src="${getAssetUrl(cone.preview || cone.icon)}" alt="${escapeHtml(cone.name)}" onerror="this.src='${getAssetUrl(cone.icon, true)}'" />
          <div class="cone-stats-grid">
            <div class="stat-pill"><span>PV (Nv.80)</span><strong>${cone.stats80.hp}</strong></div>
            <div class="stat-pill"><span>ATQ (Nv.80)</span><strong>${cone.stats80.atk}</strong></div>
            <div class="stat-pill"><span>DEF (Nv.80)</span><strong>${cone.stats80.def}</strong></div>
          </div>
        </div>

        <div>
          <h3 class="drawer-section-title">Habilidade Passiva</h3>
          <div class="drawer-box">
            <div class="superimpose-tabs" role="tablist" aria-label="Sobreposição do Cone">${sButtons}</div>
            <h4 class="cone-passive-title">${escapeHtml(cone.skillName || cone.name)}</h4>
            <p class="cone-passive-desc" id="drawer-cone-desc">${formatConeDesc(cone.skillDesc, cone.params, previewRank)}</p>
          </div>
        </div>

        <div>
          <h3 class="drawer-section-title">Na Sua Conta</h3>
          <div class="drawer-box ownership-box">
            <div class="ownership-row">
              <button class="btn-chip ${isOwned ? 'is-active' : ''}" id="btn-toggle-cone-owned" type="button">
                ${isOwned ? '✓ Possuo este Cone' : '+ Marcar na minha conta'}
              </button>
              ${
                isOwned
                  ? `
                    <div class="btn-group">
                      <button class="btn-chip" id="btn-cone-dec-s" type="button" title="Diminuir Sobreposição">−</button>
                      <span class="btn-chip" style="cursor:default;">S${ownedRank}</span>
                      <button class="btn-chip" id="btn-cone-inc-s" type="button" title="Aumentar Sobreposição">+</button>
                      <button class="btn-chip" id="btn-cone-inc-copies" type="button" title="Alterar número de cópias">Cópias: ${ownedCopies}</button>
                    </div>
                  `
                  : ''
              }
            </div>
            ${
              isOwned
                ? `<input type="text" class="ownership-note-input" id="input-cone-note" value="${escapeHtml(ownedNote)}" placeholder="Nota rápida (ex: Equipado no Sunday / Mydei)..." />`
                : '<p class="muted" style="margin:0;">Marque para controlar sua Sobreposição (S1–S5) e filtrar rapidamente na Bancada.</p>'
            }
          </div>
        </div>

        <div>
          <h3 class="drawer-section-title">Regras do Motor</h3>
          ${ruleHtml}
        </div>
      `;

      openDrawer({
        icon: getAssetUrl(cone.icon),
        iconFallback: getAssetUrl(cone.icon, true),
        eyebrow: `${'★'.repeat(cone.rarity)} • ${pathObj?.name || cone.path}`,
        title: cone.name,
        bodyHtml,
        onMounted: (bodyEl) => {
          bodyEl.querySelectorAll('[data-preview-s]').forEach((btn) => {
            btn.addEventListener('click', () => {
              previewRank = Number(btn.dataset.previewS) - 1;
              bodyEl.querySelectorAll('[data-preview-s]').forEach((b) => {
                b.classList.toggle('is-active', Number(b.dataset.previewS) - 1 === previewRank);
              });
              const descEl = bodyEl.querySelector('#drawer-cone-desc');
              if (descEl) descEl.innerHTML = formatConeDesc(cone.skillDesc, cone.params, previewRank);
            });
          });

          bodyEl.querySelector('#btn-toggle-cone-owned')?.addEventListener('click', () => {
            if (isOwned) {
              setOwnedEntry(cone.id, null);
            } else {
              setOwnedEntry(cone.id, { owned: true, superimpose: previewRank + 1, copies: 1, note: '' });
            }
            renderBody();
          });

          bodyEl.querySelector('#btn-cone-dec-s')?.addEventListener('click', () => {
            const nextS = Math.max(1, ownedRank - 1);
            previewRank = nextS - 1;
            setOwnedEntry(cone.id, { ...currentOwned, superimpose: nextS });
            renderBody();
          });

          bodyEl.querySelector('#btn-cone-inc-s')?.addEventListener('click', () => {
            const nextS = Math.min(5, ownedRank + 1);
            previewRank = nextS - 1;
            setOwnedEntry(cone.id, { ...currentOwned, superimpose: nextS });
            renderBody();
          });

          bodyEl.querySelector('#btn-cone-inc-copies')?.addEventListener('click', () => {
            const nextCopies = ownedCopies >= 5 ? 1 : ownedCopies + 1;
            setOwnedEntry(cone.id, { ...currentOwned, copies: nextCopies });
            renderBody();
          });

          bodyEl.querySelector('#input-cone-note')?.addEventListener('change', (e) => {
            setOwnedEntry(cone.id, { ...currentOwned, note: e.target.value });
          });
        }
      });
    };

    renderBody();
  }

  function closeFilterPanel() {
    filterPanel.hidden = true;
    filterBtn.setAttribute('aria-expanded', 'false');
    syncFilterUI();
  }

  // Eventos de UI
  filterBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = filterPanel.hidden;
    filterPanel.hidden = !willOpen;
    filterBtn.setAttribute('aria-expanded', String(willOpen));
    syncFilterUI();
  });

  filterPanel.addEventListener('click', (e) => {
    e.stopPropagation();
    const rOpt = e.target.closest('[data-cone-rarity]');
    if (rOpt) {
      activeRarity = rOpt.dataset.coneRarity;
      render();
      return;
    }
    const pOpt = e.target.closest('[data-cone-path]');
    if (pOpt) {
      activePath = pOpt.dataset.conePath;
      render();
      return;
    }
    const oOpt = e.target.closest('[data-cone-owned]');
    if (oOpt) {
      ownedFilter = oOpt.dataset.coneOwned;
      render();
      return;
    }
    const sOpt = e.target.closest('[data-cone-sort]');
    if (sOpt) {
      sortMode = sOpt.dataset.coneSort;
      render();
    }
  });

  document.getElementById('btn-cone-filters-reset')?.addEventListener('click', () => {
    activeRarity = 'all';
    activePath = 'all';
    ownedFilter = 'all';
    sortMode = 'rarity';
    render();
  });

  document.getElementById('btn-cone-filters-close')?.addEventListener('click', closeFilterPanel);

  activeChipsEl.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-clear-cone-chip]');
    if (!chip) return;
    const key = chip.dataset.clearConeChip;
    if (key === 'rarity') activeRarity = 'all';
    if (key === 'path') activePath = 'all';
    if (key === 'owned') ownedFilter = 'all';
    if (key === 'sort') sortMode = 'rarity';
    render();
  });

  document.addEventListener('click', (e) => {
    if (!filterPanel.hidden && !filterPanel.contains(e.target) && !filterBtn.contains(e.target)) {
      closeFilterPanel();
    }
  });

  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchDebounce);
    const val = e.target.value;
    searchDebounce = setTimeout(() => {
      searchQuery = val;
      render();
    }, 120);
  });

  loadMoreBtn.addEventListener('click', appendNextChunk);

  // Carregamento progressivo automático ao rolar
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !loadMoreWrap.hidden) {
          appendNextChunk();
        }
      },
      { rootMargin: '260px' }
    );
    observer.observe(loadMoreWrap);
  }

  gridEl.addEventListener('click', (e) => {
    const card = e.target.closest('.cone-card');
    if (card) showConeDrawer(card.dataset.coneId);
  });

  function hydrateFromCompact(compact) {
    pathsMap = new Map(compact.paths.map((p) => [p.id, p]));
    allCones = compact.cones.map((c) => {
      const pathName = pathsMap.get(c.path)?.name || c.path || '';
      return {
        ...c,
        searchable: normalizeText([c.name, c.skillName, c.skillDesc, pathName].join(' '))
      };
    });
    loaded = true;
    buildPathFilterOptions();
    render();
  }

  async function load({ forceRefresh = false } = {}) {
    if (loaded && !forceRefresh) {
      render();
      return { totalCones: allCones.length };
    }
    if (loadPromise && !forceRefresh) return loadPromise;

    loadPromise = (async () => {
      const rulesPromise = loadLocalJson('./data/cone_rules.json').catch(() => ({ cones: {} }));

      if (!forceRefresh) {
        const cached = readCompactCache('cones');
        if (cached && Array.isArray(cached.cones) && cached.cones.length) {
          const rulesObj = await rulesPromise;
          coneRules = rulesObj.cones || {};
          hydrateFromCompact(cached);
          return { totalCones: allCones.length };
        }
      }

      renderSkeletons();
      setStatus('Carregando catálogo de Cones de Luz...');
      try {
        const [conesObj, ranksObj, promosObj, pathsObj, rulesObj] = await Promise.all([
          fetchCatalogJson('index_new/pt/light_cones.json'),
          fetchCatalogJson('index_new/pt/light_cone_ranks.json'),
          fetchCatalogJson('index_new/pt/light_cone_promotions.json'),
          fetchCatalogJson('index_new/pt/paths.json'),
          rulesPromise
        ]);

        coneRules = rulesObj.cones || {};
        const paths = Object.values(pathsObj || {})
          .filter((p) => p && p.id)
          .map((p) => ({
            id: p.id,
            name: p.name || p.text || p.id,
            icon: p.icon || ''
          }));

        const cones = Object.values(conesObj || {})
          .filter((c) => c && c.id && c.name)
          .map((c) => {
            const rank = ranksObj?.[c.id] || {};
            return {
              id: String(c.id),
              numericId: Number(c.id),
              name: c.name,
              rarity: Number(c.rarity) || 3,
              path: c.path || '',
              icon: c.icon || '',
              preview: c.preview || '',
              skillName: rank.skill || '',
              skillDesc: rank.desc || '',
              params: rank.params || [],
              stats80: computeLevel80Stats(promosObj?.[c.id])
            };
          });

        const compact = { paths, cones };
        writeCompactCache('cones', compact);
        hydrateFromCompact(compact);
        return { totalCones: allCones.length };
      } catch (err) {
        gridEl.innerHTML = '';
        setStatus(`Não foi possível carregar os Cones de Luz agora (${err.message}).`, true, true);
        return { totalCones: 0 };
      } finally {
        loadPromise = null;
      }
    })();

    return loadPromise;
  }

  return { load, render, isLoaded: () => loaded };
}
