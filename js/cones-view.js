import { getAssetUrl, loadLocalJson, loadStarRailResJson } from './data-loader.js';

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

  let activeRarity = 'all';
  let activePath = 'all';
  let ownedOnly = false;
  let sortMode = 'rarity'; // 'rarity' | 'newest' | 'name'
  let searchQuery = '';

  const gridEl = document.getElementById('cones-grid');
  const statusEl = document.getElementById('cones-status');
  const pathFiltersEl = document.getElementById('cone-path-filters');
  const searchInput = document.getElementById('cone-search-input');
  const ownedOnlyBtn = document.getElementById('btn-cone-owned-only');
  const sortBtn = document.getElementById('btn-sort-cones');
  const sortLabel = document.getElementById('sort-cones-label');

  const countAllEl = document.getElementById('count-cones-all');
  const count5El = document.getElementById('count-cones-5');
  const count4El = document.getElementById('count-cones-4');
  const count3El = document.getElementById('count-cones-3');
  const countOwnedEl = document.getElementById('count-cones-owned');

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

  function buildPathFilterBar() {
    const usedPathIds = new Set(allCones.map((c) => c.path));
    const orderedPaths = [...pathsMap.values()].filter((p) => usedPathIds.has(p.id));

    const buttonsHtml = [
      `<button class="path-pill ${activePath === 'all' ? 'is-active' : ''}" data-cone-path="all" type="button">Todos os Caminhos</button>`,
      ...orderedPaths.map(
        (p) => `
          <button class="path-pill ${activePath === p.id ? 'is-active' : ''}" data-cone-path="${escapeHtml(p.id)}" type="button">
            ${p.icon ? `<img src="${getAssetUrl(p.icon)}" data-fallback="${getAssetUrl(p.icon, true)}" alt="" />` : ''}
            <span>${escapeHtml(p.name)}</span>
          </button>
        `
      )
    ].join('');

    pathFiltersEl.innerHTML = buttonsHtml;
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

  function render() {
    if (!loaded) return;

    const ownedCones = getAccount()?.cones || {};
    const ownedCount = Object.values(ownedCones).filter((c) => c?.owned).length;
    countAllEl.textContent = allCones.length;
    count5El.textContent = allCones.filter((c) => c.rarity === 5).length;
    count4El.textContent = allCones.filter((c) => c.rarity === 4).length;
    count3El.textContent = allCones.filter((c) => c.rarity === 3).length;
    countOwnedEl.textContent = ownedCount;

    const query = normalizeText(searchQuery.trim());
    const filtered = allCones
      .filter((c) => activeRarity === 'all' || c.rarity === Number(activeRarity))
      .filter((c) => activePath === 'all' || c.path === activePath)
      .filter((c) => !ownedOnly || Boolean(ownedCones[c.id]?.owned))
      .filter((c) => !query || c.searchable.includes(query))
      .sort((a, b) => {
        if (sortMode === 'name') return a.name.localeCompare(b.name, 'pt-BR');
        if (sortMode === 'newest') return b.numericId - a.numericId;
        if (b.rarity !== a.rarity) return b.rarity - a.rarity;
        return b.numericId - a.numericId;
      });

    if (!filtered.length) {
      gridEl.innerHTML = '';
      setStatus(
        ownedOnly && ownedCount === 0
          ? 'Você ainda não marcou nenhum Cone de Luz na sua conta. Clique em qualquer cone para registrar.'
          : 'Nenhum Cone de Luz encontrado com os filtros atuais.'
      );
      return;
    }

    setStatus('');
    gridEl.innerHTML = filtered
      .map((cone) => {
        const pathObj = pathsMap.get(cone.path);
        const owned = ownedCones[cone.id];
        const hasRule = Boolean(coneRules[cone.id]);
        const stars = '★'.repeat(cone.rarity);

        return `
          <button class="cone-card rarity-${cone.rarity}" type="button" data-cone-id="${cone.id}">
            <div class="cone-thumb">
              <img src="${getAssetUrl(cone.icon)}" data-fallback="${getAssetUrl(cone.icon, true)}" alt="" loading="lazy" />
            </div>
            <div class="cone-info">
              <div>
                <div class="cone-meta-top">
                  <span class="cone-path-tag">
                    ${pathObj?.icon ? `<img src="${getAssetUrl(pathObj.icon)}" alt="" loading="lazy" />` : ''}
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
              Atributos e passiva S1–S5 lidos automaticamente do StarRailRes. Regras de buff dinâmico na Bancada podem ser registradas em <code>data/cone_rules.json</code>.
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
          <h3 class="drawer-section-title">Regras do Motor (Cérebro)</h3>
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

  // Eventos de UI
  document.querySelectorAll('[data-cone-rarity]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRarity = btn.dataset.coneRarity;
      document.querySelectorAll('[data-cone-rarity]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.coneRarity === activeRarity);
      });
      render();
    });
  });

  pathFiltersEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cone-path]');
    if (!btn) return;
    activePath = btn.dataset.conePath;
    pathFiltersEl.querySelectorAll('[data-cone-path]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.conePath === activePath);
    });
    render();
  });

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    render();
  });

  ownedOnlyBtn.addEventListener('click', () => {
    ownedOnly = !ownedOnly;
    ownedOnlyBtn.classList.toggle('is-active', ownedOnly);
    ownedOnlyBtn.setAttribute('aria-pressed', String(ownedOnly));
    render();
  });

  sortBtn.addEventListener('click', () => {
    const modes = ['rarity', 'newest', 'name'];
    const labels = { rarity: 'Raridade', newest: 'Mais recentes', name: 'A–Z' };
    sortMode = modes[(modes.indexOf(sortMode) + 1) % modes.length];
    sortLabel.textContent = labels[sortMode];
    render();
  });

  gridEl.addEventListener('click', (e) => {
    const card = e.target.closest('.cone-card');
    if (card) showConeDrawer(card.dataset.coneId);
  });

  async function load({ forceRefresh = false } = {}) {
    if (loaded && !forceRefresh) {
      render();
      return { totalCones: allCones.length };
    }

    renderSkeletons();
    setStatus('Carregando catálogo oficial de Cones de Luz (PT-BR)...');
    try {
      const [conesObj, ranksObj, promosObj, pathsObj, rulesObj] = await Promise.all([
        loadStarRailResJson('index_new/pt/light_cones.json', { forceRefresh }),
        loadStarRailResJson('index_new/pt/light_cone_ranks.json', { forceRefresh }),
        loadStarRailResJson('index_new/pt/light_cone_promotions.json', { forceRefresh }),
        loadStarRailResJson('index_new/pt/paths.json', { forceRefresh }),
        loadLocalJson('./data/cone_rules.json').catch(() => ({ cones: {} }))
      ]);

      coneRules = rulesObj.cones || {};
      pathsMap = new Map();
      for (const p of Object.values(pathsObj || {})) {
        if (!p || !p.id) continue;
        pathsMap.set(p.id, {
          id: p.id,
          name: p.name || p.text || p.id,
          icon: p.icon || ''
        });
      }

      allCones = Object.values(conesObj || {})
        .filter((c) => c && c.id && c.name)
        .map((c) => {
          const rank = ranksObj?.[c.id] || {};
          const stats80 = computeLevel80Stats(promosObj?.[c.id]);
          const pathName = pathsMap.get(c.path)?.name || c.path || '';
          const searchable = normalizeText(
            [c.name, rank.skill || '', rank.desc || '', pathName].join(' ')
          );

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
            stats80,
            searchable
          };
        });

      loaded = true;
      buildPathFilterBar();
      render();
      return { totalCones: allCones.length };
    } catch (err) {
      gridEl.innerHTML = '';
      setStatus(`Não foi possível carregar os Cones de Luz agora (${err.message}). Tente atualizar o cache.`, true);
      return { totalCones: 0 };
    }
  }

  return { load, render, isLoaded: () => loaded };
}
