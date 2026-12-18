import {
  bindImageFallbacks,
  fetchCatalogJson,
  getAssetUrl,
  loadLocalJson,
  readCompactCache,
  writeCompactCache
} from './data-loader.js';
import {
  cleanGameMarkup,
  escapeHtml,
  formatParameterizedDesc,
  highlightGameText
} from './text-format.js';

const PAGE_SIZE = 35;

const TRAILBLAZER_PATHS = {
  '8001': 'Desbravador',
  '8002': 'Desbravadora',
  '8003': 'Desbravador',
  '8004': 'Desbravadora',
  '8005': 'Desbravador',
  '8006': 'Desbravadora',
  '8007': 'Desbravador',
  '8008': 'Desbravadora',
  '8009': 'Desbravador',
  '8010': 'Desbravadora'
};

const ODE_TARGET_HINTS = [
  { charId: '1415', shortName: 'Cyrene',        keywords: ['ego', 'cyrene', 'todas as vidas'] },
  { charId: '1404', shortName: 'Mydei',         keywords: ['conflito', 'mydei'] },
  { charId: '1408', shortName: 'Phainon',       keywords: ['portador do mundo', 'phainon', 'mundo'] },
  { charId: '1407', shortName: 'Castorice',     keywords: ['vida e a morte', 'morte', 'castorice'] },
  { charId: '1405', shortName: 'Anaxa',         keywords: ['razao', 'anaxa'] },
  { charId: '1406', shortName: 'Cipher',        keywords: ['trapaca', 'enganacao', 'cipher'] },
  { charId: '1402', shortName: 'Aglaea',        keywords: ['romance', 'aglaea'] },
  { charId: '1409', shortName: 'Hyacine',       keywords: ['ceu', 'hyacine'] },
  { charId: '1403', shortName: 'Tribbie',       keywords: ['passagem', 'tribbie'] },
  { charId: '1410', shortName: 'Hysilens',      keywords: ['oceano', 'hysilens'] },
  { charId: '1412', shortName: 'Cerydra',       keywords: ['lei', 'cerydra'] },
  { charId: '1414', shortName: 'Dan Heng • PT', keywords: ['terra', 'permansor terrae'] },
  { charId: '1413', shortName: 'Noite Eterna',  keywords: ['tempo', 'noite eterna', 'evernight'] },
  { charId: '8008', shortName: 'Desbravadora',  keywords: ['criacao', 'desbravador', 'desbravadora', 'genese'] }
];

function isMaleTrailblazer(id) {
  const num = Number(id);
  return num >= 8000 && num < 9000 && num % 2 === 1;
}

function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function roleClass(role = '') {
  const r = normalizeText(role);
  if (r.includes('sustent')) return 'role-sustain';
  if (r.includes('suporte') && !r.includes('dano')) return 'role-support';
  if (r.includes('dps')) return 'role-dps';
  return '';
}

function shortSkillLabel(typeText = '', type = '') {
  const t = normalizeText(typeText || type);
  if (t.includes('memoduende') || t.includes('memoespirito')) {
    if (t.includes('pericia')) return 'Memo Per.';
    if (t.includes('talento')) return 'Memo Tal.';
    return 'Memo';
  }
  if (t.includes('basico') || t === 'normal') return 'Básico';
  if (t.includes('suprema') || t === 'ultra') return 'Suprema';
  if (t.includes('pericia') || t === 'bpskill') return 'Perícia';
  if (t.includes('talento') || t === 'talent') return 'Talento';
  if (t.includes('tecnica') || t === 'maze') return 'Técnica';
  if (t.includes('euforia')) return 'Euforia';
  return (typeText || type || 'Kit').slice(0, 8);
}

function resolveOdeMeta(odeSkill, allChars, charId) {
  const cleanName = cleanGameMarkup(odeSkill.name || '', charId);
  const cleanDesc = cleanGameMarkup(odeSkill.desc || '', charId);
  const haystack = normalizeText(`${cleanName} ${cleanDesc}`);

  for (const hint of ODE_TARGET_HINTS) {
    if (hint.keywords.some((kw) => haystack.includes(kw))) {
      const targetChar = allChars.find((c) => c.id === hint.charId) || null;
      return {
        targetChar,
        shortName: hint.shortName,
        fullName: targetChar?.displayName || hint.shortName,
        portrait: targetChar?.icon || odeSkill.icon || '',
        preview: targetChar?.preview || targetChar?.icon || odeSkill.icon || ''
      };
    }
  }

  return {
    targetChar: null,
    shortName: cleanName.replace(/^Ode\s+(?:à|ao|a|aos|às)\s+/i, '').slice(0, 12),
    fullName: cleanName,
    portrait: odeSkill.icon || '',
    preview: odeSkill.icon || ''
  };
}

function computeCharLevel80Stats(promoEntry) {
  const values = promoEntry?.values;
  if (!Array.isArray(values) || !values.length) {
    return { hp: 0, atk: 0, def: 0, spd: 0 };
  }
  const maxAsc = values[values.length - 1];
  const calc = (stat) => (stat ? Math.floor((stat.base || 0) + (stat.step || 0) * 79) : 0);
  const spd = maxAsc.spd ? Math.round((maxAsc.spd.base || 0) + (maxAsc.spd.step || 0) * 79) : 0;
  return {
    hp: calc(maxAsc.hp),
    atk: calc(maxAsc.atk),
    def: calc(maxAsc.def),
    spd
  };
}

function resolveDisplayName(charObj, pathName) {
  const raw = String(charObj.name || '');
  if (raw.includes('{NICKNAME}')) {
    const id = String(charObj.id);
    const base = TRAILBLAZER_PATHS[id] || (Number(id) % 2 === 0 ? 'Desbravadora' : 'Desbravador');
    return pathName ? `${base} (${pathName.replace(/^A\s+/i, '')})` : base;
  }
  return raw;
}

export function createRosterController({
  getAccount,
  persistAccount,
  openDrawer,
  getConeById,
  openConeById
}) {
  let allChars = [];
  let elementsMap = new Map();
  let pathsMap = new Map();
  let signatureCones = {};
  let charRules = {};
  let charGroups = {};
  let prosConsMap = {};

  let ranksCache = null;
  let ranksPromise = null;
  let skillsCache = null;
  let skillsPromise = null;

  let loaded = false;
  let loadPromise = null;

  let activeElement = 'all';
  let activePath = 'all';
  let activeRarity = 'all';
  let ownedFilter = 'all';
  let sortMode = 'name';
  let searchQuery = '';

  let currentFiltered = [];
  let renderedCount = 0;
  let searchDebounce = null;

  const gridEl = document.getElementById('roster-grid');
  const statusEl = document.getElementById('roster-status');
  const elementFiltersEl = document.getElementById('roster-element-filters');
  const pathFiltersEl = document.getElementById('roster-path-filters');
  const searchInput = document.getElementById('roster-search-input');
  const resultCountEl = document.getElementById('roster-result-count');
  const loadMoreWrap = document.getElementById('roster-load-more-wrap');
  const loadMoreBtn = document.getElementById('btn-roster-load-more');

  const filterBtn = document.getElementById('btn-roster-filters');
  const filterPanel = document.getElementById('roster-filter-panel');
  const filterBadge = document.getElementById('roster-filter-badge');
  const activeChipsEl = document.getElementById('roster-active-chips');

  const countAllEl = document.getElementById('count-roster-all');
  const count5El = document.getElementById('count-roster-5');
  const count4El = document.getElementById('count-roster-4');
  const countOwnedEl = document.getElementById('count-roster-owned');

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
      ${showRetry ? '<button class="btn-chip" id="btn-retry-roster" type="button">Tentar novamente</button>' : ''}
    `;
    statusEl.querySelector('#btn-retry-roster')?.addEventListener('click', () => {
      load({ forceRefresh: true });
    });
  }

  function renderSkeletons() {
    gridEl.innerHTML = Array.from({ length: 10 }, () => '<div class="skeleton-card skeleton-char"></div>').join('');
  }

  function getOwnedChar(charId) {
    const account = getAccount();
    return account?.characters?.[String(charId)] || null;
  }

  function setOwnedChar(charId, data) {
    const account = getAccount();
    if (!account.characters || typeof account.characters !== 'object') account.characters = {};
    if (!data || !data.owned) {
      delete account.characters[String(charId)];
    } else {
      account.characters[String(charId)] = {
        owned: true,
        eidolon: Math.min(6, Math.max(0, Number(data.eidolon) || 0)),
        level: Math.min(80, Math.max(1, Number(data.level) || 80)),
        styleProfile: String(data.styleProfile || '').trim()
      };
    }
    persistAccount();
    render();
  }

  function ensureRanksLoaded() {
    if (ranksCache) return Promise.resolve(ranksCache);
    if (!ranksPromise) {
      ranksPromise = fetchCatalogJson('index_new/pt/character_ranks.json')
        .then((data) => {
          ranksCache = data || {};
          return ranksCache;
        })
        .catch(() => ({}))
        .finally(() => {
          ranksPromise = null;
        });
    }
    return ranksPromise;
  }

  function ensureSkillsLoaded() {
    if (skillsCache) return Promise.resolve(skillsCache);
    if (!skillsPromise) {
      skillsPromise = fetchCatalogJson('index_new/pt/character_skills.json')
        .then((data) => {
          skillsCache = data || {};
          return skillsCache;
        })
        .catch(() => ({}))
        .finally(() => {
          skillsPromise = null;
        });
    }
    return skillsPromise;
  }

  function buildQuickFilterBars() {
    const usedEls = new Set(allChars.map((c) => c.element));
    const orderedEls = [...elementsMap.values()].filter((e) => usedEls.has(e.id));

    elementFiltersEl.innerHTML = [
      `<button class="filter-opt ${activeElement === 'all' ? 'is-active' : ''}" data-roster-element="all" type="button">Todos</button>`,
      ...orderedEls.map(
        (el) => `
          <button class="filter-opt ${activeElement === el.id ? 'is-active' : ''}" data-roster-element="${escapeHtml(el.id)}" type="button">
            ${el.icon ? `<img src="${getAssetUrl(el.icon)}" data-fallback="${getAssetUrl(el.icon, true)}" alt="" loading="lazy" />` : ''}
            <span>${escapeHtml(el.name)}</span>
          </button>
        `
      )
    ].join('');

    const usedPaths = new Set(allChars.map((c) => c.path));
    const orderedPaths = [...pathsMap.values()].filter((p) => usedPaths.has(p.id));

    pathFiltersEl.innerHTML = [
      `<button class="filter-opt ${activePath === 'all' ? 'is-active' : ''}" data-roster-path="all" type="button">Todos</button>`,
      ...orderedPaths.map(
        (p) => `
          <button class="filter-opt ${activePath === p.id ? 'is-active' : ''}" data-roster-path="${escapeHtml(p.id)}" type="button">
            ${p.icon ? `<img src="${getAssetUrl(p.icon)}" data-fallback="${getAssetUrl(p.icon, true)}" alt="" loading="lazy" />` : ''}
            <span>${escapeHtml(p.name)}</span>
          </button>
        `
      )
    ].join('');

    bindImageFallbacks(elementFiltersEl);
    bindImageFallbacks(pathFiltersEl);
  }

  function syncFilterUI() {
    elementFiltersEl.querySelectorAll('[data-roster-element]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.rosterElement === activeElement);
    });
    pathFiltersEl.querySelectorAll('[data-roster-path]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.rosterPath === activePath);
    });
    filterPanel.querySelectorAll('[data-roster-rarity]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.rosterRarity === activeRarity);
    });
    filterPanel.querySelectorAll('[data-roster-owned]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.rosterOwned === ownedFilter);
    });
    filterPanel.querySelectorAll('[data-roster-sort]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.rosterSort === sortMode);
    });

    const chips = [];
    if (activeRarity !== 'all') chips.push({ key: 'rarity', label: `Raridade: ${activeRarity}★` });
    if (ownedFilter === 'owned') chips.push({ key: 'owned', label: 'Apenas minha conta' });
    if (ownedFilter === 'missing') chips.push({ key: 'owned', label: 'Ainda não possuo' });
    if (sortMode !== 'name') {
      const labels = {
        newest: 'Ordem: Mais recentes',
        owned: 'Ordem: Minha conta',
        rarity: 'Ordem: Raridade'
      };
      chips.push({ key: 'sort', label: labels[sortMode] || sortMode });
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
        .map((c) => `<button class="active-chip" data-clear-roster-chip="${c.key}" type="button">${escapeHtml(c.label)} &times;</button>`)
        .join('');
    }
  }

  function renderGroupTag(groupKey, compact = false) {
    if (!groupKey || !charGroups[groupKey]) return '';
    const g = charGroups[groupKey];
    const text = compact ? g.badge || g.label : g.label;
    return `<span class="tag-group" style="--grp-color: ${escapeHtml(g.color || '#f472b6')};">${escapeHtml(text)}</span>`;
  }

  function buildCharCardHtml(char, ownedChars) {
    const elObj = elementsMap.get(char.element);
    const pathObj = pathsMap.get(char.path);
    const owned = ownedChars[char.id];
    const rule = charRules[char.id];
    const hasSig = Boolean(signatureCones[char.id]);
    const stars = '★'.repeat(char.rarity);

    const artPrimary = getAssetUrl(char.preview || char.icon);
    const artFallback = getAssetUrl(char.icon, true);

    return `
      <button class="char-card rarity-${char.rarity} ${owned?.owned ? 'is-owned' : ''}" type="button" data-char-id="${char.id}">
        <div class="char-art-wrap">
          <img class="char-art" src="${artPrimary}" data-fallback="${artFallback}" alt="${escapeHtml(char.displayName)}" loading="lazy" decoding="async" />
          <div class="char-art-scrim"></div>

          <div class="char-top-badges">
            <span class="char-icon-badge" title="${escapeHtml(elObj?.name || char.element)}">
              ${elObj?.icon ? `<img src="${getAssetUrl(elObj.icon)}" data-fallback="${getAssetUrl(elObj.icon, true)}" alt="" loading="lazy" decoding="async" />` : ''}
            </span>
            <span class="char-icon-badge" title="${escapeHtml(pathObj?.name || char.path)}">
              ${pathObj?.icon ? `<img src="${getAssetUrl(pathObj.icon)}" data-fallback="${getAssetUrl(pathObj.icon, true)}" alt="" loading="lazy" decoding="async" />` : ''}
            </span>
          </div>

          <div class="char-top-right">
            ${
              owned?.owned
                ? `<span class="badge-eidolon">E${owned.eidolon}</span>`
                : `<span class="char-stars star-${char.rarity}">${stars}</span>`
            }
          </div>

          <div class="char-bottom-overlay">
            <div class="char-meta-tags">
              ${renderGroupTag(rule?.group, true)}
              ${owned?.styleProfile ? `<span class="tag-profile">${escapeHtml(owned.styleProfile)}</span>` : ''}
            </div>
            <h2 class="char-name">${escapeHtml(char.displayName)}</h2>
            <div class="char-subline">
              <span>${escapeHtml((pathObj?.name || char.path).replace(/^A\s+/i, ''))}</span>
            </div>
          </div>
        </div>
        ${hasSig ? '<span class="char-sig-dot" title="Possui Cone Assinatura mapeado"></span>' : ''}
      </button>
    `;
  }

  function appendNextChunk() {
    const ownedChars = getAccount()?.characters || {};
    const slice = currentFiltered.slice(renderedCount, renderedCount + PAGE_SIZE);
    if (!slice.length) {
      loadMoreWrap.hidden = true;
      return;
    }

    const fragmentHtml = slice.map((c) => buildCharCardHtml(c, ownedChars)).join('');
    gridEl.insertAdjacentHTML('beforeend', fragmentHtml);
    renderedCount += slice.length;
    bindImageFallbacks(gridEl);

    const remaining = currentFiltered.length - renderedCount;
    if (remaining > 0) {
      loadMoreWrap.hidden = false;
      loadMoreBtn.textContent = `Carregar mais personagens (${remaining} restantes)`;
    } else {
      loadMoreWrap.hidden = true;
    }
  }

  function render() {
    syncFilterUI();
    if (!loaded) return;

    const ownedChars = getAccount()?.characters || {};
    const visibleIds = new Set(allChars.map((c) => c.id));
    const ownedCount = Object.entries(ownedChars).filter(([id, c]) => visibleIds.has(id) && c?.owned).length;
    countAllEl.textContent = allChars.length;
    count5El.textContent = allChars.filter((c) => c.rarity === 5).length;
    count4El.textContent = allChars.filter((c) => c.rarity === 4).length;
    countOwnedEl.textContent = ownedCount;

    const query = normalizeText(searchQuery.trim());
    currentFiltered = allChars
      .filter((c) => activeElement === 'all' || c.element === activeElement)
      .filter((c) => activePath === 'all' || c.path === activePath)
      .filter((c) => activeRarity === 'all' || c.rarity === Number(activeRarity))
      .filter((c) => {
        const isOwned = Boolean(ownedChars[c.id]?.owned);
        if (ownedFilter === 'owned') return isOwned;
        if (ownedFilter === 'missing') return !isOwned;
        return true;
      })
      .filter((c) => !query || c.searchable.includes(query))
      .sort((a, b) => {
        if (sortMode === 'name') return a.displayName.localeCompare(b.displayName, 'pt-BR');
        if (sortMode === 'owned') {
          const aOwned = ownedChars[a.id]?.owned ? 1 : 0;
          const bOwned = ownedChars[b.id]?.owned ? 1 : 0;
          if (bOwned !== aOwned) return bOwned - aOwned;
          return a.displayName.localeCompare(b.displayName, 'pt-BR');
        }
        if (sortMode === 'rarity') {
          if (b.rarity !== a.rarity) return b.rarity - a.rarity;
          return a.displayName.localeCompare(b.displayName, 'pt-BR');
        }
        return b.sortKey - a.sortKey;
      });

    resultCountEl.textContent = `${currentFiltered.length} ${currentFiltered.length === 1 ? 'personagem' : 'personagens'}`;
    gridEl.innerHTML = '';
    renderedCount = 0;

    if (!currentFiltered.length) {
      loadMoreWrap.hidden = true;
      setStatus(
        ownedFilter === 'owned' && ownedCount === 0
          ? 'Você ainda não marcou nenhum personagem na sua conta. Clique em qualquer personagem para registrar seu Eidolon.'
          : 'Nenhum personagem encontrado com os filtros atuais.'
      );
      return;
    }

    setStatus('');
    appendNextChunk();
  }

  async function showCharDrawer(charId) {
    const char = allChars.find((c) => c.id === String(charId));
    if (!char) return;

    const elObj = elementsMap.get(char.element);
    const pathObj = pathsMap.get(char.path);
    const rule = charRules[char.id];
    const prosCons = prosConsMap[char.id] || null;
    const sigConeId = signatureCones[char.id] || null;
    const sigCone = sigConeId && typeof getConeById === 'function' ? await getConeById(sigConeId) : null;

    let selectedEidolonTab = 1;
    let selectedSkillIdx = 0;
    let selectedOdeIdx = 0;
    let ranksData = ranksCache;
    let skillsData = skillsCache;

    const renderBody = () => {
      const currentOwned = getOwnedChar(char.id);
      const isOwned = Boolean(currentOwned?.owned);
      const ownedEidolon = currentOwned?.eidolon ?? 0;
      const ownedProfile = currentOwned?.styleProfile || '';

      const ownedCones = getAccount()?.cones || {};
      const sigOwned = sigConeId ? ownedCones[sigConeId] : null;

      const sigHtml = sigCone
        ? `
          <div>
            <h3 class="drawer-section-title">Cone Assinatura</h3>
            <button class="sig-cone-card" id="btn-open-sig-cone" type="button">
              <img src="${getAssetUrl(sigCone.icon)}" data-fallback="${getAssetUrl(sigCone.icon, true)}" alt="${escapeHtml(sigCone.name)}" />
              <div class="sig-cone-info">
                <div class="sig-cone-top">
                  <span class="badge-brain">Assinatura</span>
                  ${
                    sigOwned?.owned
                      ? `<span class="badge-vault has-items">Você possui • S${sigOwned.superimpose}</span>`
                      : '<span class="badge-vault">Não possui</span>'
                  }
                </div>
                <strong class="sig-cone-name">${escapeHtml(sigCone.name)}</strong>
                <span class="sig-cone-cta">Ver detalhes S1–S5 →</span>
              </div>
            </button>
          </div>
        `
        : '';

      // Bloco Função, Subtipos & Escalonamento (100% dos 94 personagens)
      const hasRule = Boolean(rule);
      const ruleHtml = hasRule
        ? `
          <div>
            <h3 class="drawer-section-title">Função, Subtipos &amp; Escalonamento</h3>
            <div class="drawer-box">
              <div class="kit-meta-header">
                ${rule.role ? `<span class="role-pill ${roleClass(rule.role)}">${escapeHtml(rule.role)}</span>` : ''}
                ${renderGroupTag(rule.group, false)}
              </div>

              ${
                rule.scaling?.length || rule.secondaryScaling?.length
                  ? `
                    <div class="scaling-row">
                      <span class="scaling-label">Escala com</span>
                      ${(rule.scaling || []).map((s) => `<span class="scaling-chip">${escapeHtml(s)}</span>`).join('')}
                      ${(rule.secondaryScaling || []).map((s) => `<span class="scaling-chip-sec">${escapeHtml(s)}</span>`).join('')}
                    </div>
                  `
                  : ''
              }

              ${
                rule.subtypes?.length
                  ? `
                    <div class="rule-chip-list">
                      ${rule.subtypes.map((t) => `<span class="rule-chip">${escapeHtml(t)}</span>`).join('')}
                    </div>
                  `
                  : ''
              }

              ${rule.engineNote ? `<p class="rule-note">${highlightGameText(rule.engineNote, char.id)}</p>` : ''}

              ${
                rule.condition
                  ? `
                    <div class="condition-callout">
                      <strong>Condição &amp; Limite</strong>
                      ${highlightGameText(rule.condition, char.id)}
                    </div>
                  `
                  : ''
              }
            </div>
          </div>
        `
        : '';

      const prosConsHtml =
        prosCons && (prosCons.pros?.length || prosCons.cons?.length)
          ? `
            <div>
              <h3 class="drawer-section-title">Análise Rápida</h3>
              <div class="pros-cons-grid">
                <div class="pros-box">
                  <span class="pc-badge pc-badge-pro">+ PRÓS</span>
                  <ul>
                    ${(prosCons.pros || []).map((item) => `<li>${highlightGameText(item, char.id)}</li>`).join('')}
                  </ul>
                </div>
                <div class="cons-box">
                  <span class="pc-badge pc-badge-con">− CONTRAS</span>
                  <ul>
                    ${(prosCons.cons || []).map((item) => `<li>${highlightGameText(item, char.id)}</li>`).join('')}
                  </ul>
                </div>
              </div>
            </div>
          `
          : '';

      let skillsHtml = `
        <div class="drawer-box">
          <p class="muted" style="margin:0;">Carregando habilidades...</p>
        </div>
      `;

      if (skillsData) {
        const seenKeys = new Set();
        const rawEntries = (char.skills || [])
          .map((sid) => skillsData[sid])
          .filter((sk) => {
            if (!sk || !sk.name || !sk.desc) return false;
            if (sk.type === 'MazeNormal') return false;
            const key = `${sk.type_text || sk.type}_${sk.name}`;
            if (seenKeys.has(key)) return false;
            seenKeys.add(key);
            return true;
          });

        const odeEntries = rawEntries.filter((sk) => /^ode\b/i.test(cleanGameMarkup(sk.name, char.id).trim()));
        const shouldGroupOdes = odeEntries.length >= 3;

        const displayTabs = shouldGroupOdes
          ? [
              ...rawEntries.filter((sk) => !odeEntries.includes(sk)),
              {
                isOdeGroup: true,
                name: 'Odes',
                type_text: 'Esta Ode, a Todas as Vidas',
                icon: odeEntries[0]?.icon || '',
                odes: odeEntries
              }
            ]
          : rawEntries;

        if (displayTabs.length) {
          if (selectedSkillIdx >= displayTabs.length) selectedSkillIdx = 0;
          const activeTab = displayTabs[selectedSkillIdx];

          let detailSectionHtml = '';

          if (activeTab.isOdeGroup) {
            if (selectedOdeIdx >= activeTab.odes.length) selectedOdeIdx = 0;
            const activeOde = activeTab.odes[selectedOdeIdx];
            const activeMeta = resolveOdeMeta(activeOde, allChars, char.id);
            const targetIdx = Math.min(9, (activeOde.params?.length || 1) - 1);

            const portraitsHtml = activeTab.odes
              .map((ode, oIdx) => {
                const meta = resolveOdeMeta(ode, allChars, char.id);
                const isSelected = oIdx === selectedOdeIdx;
                return `
                  <button class="ode-portrait-btn ${isSelected ? 'is-active' : ''}" data-select-ode="${oIdx}" type="button" title="${escapeHtml(meta.fullName + ' • ' + cleanGameMarkup(ode.name, char.id))}">
                    <span class="ode-portrait-frame">
                      <img src="${getAssetUrl(meta.portrait)}" data-fallback="${getAssetUrl(meta.portrait, true)}" alt="${escapeHtml(meta.shortName)}" loading="lazy" />
                    </span>
                    <span class="ode-portrait-name">${escapeHtml(meta.shortName)}</span>
                  </button>
                `;
              })
              .join('');

            detailSectionHtml = `
              <div class="ode-stage">
                <div class="ode-stage-head">
                  <span class="ode-stage-eyebrow">✦ Esta Ode, a Todas as Vidas</span>
                  <span class="ode-stage-count">${activeTab.odes.length} Herdeiros</span>
                </div>

                <div class="ode-gallery-grid" role="tablist" aria-label="Selecionar Herdeiro de Chrysos">
                  ${portraitsHtml}
                </div>

                <div class="ode-scroll-card">
                  <div class="ode-scroll-hero">
                    <img class="ode-scroll-avatar" src="${getAssetUrl(activeMeta.preview)}" data-fallback="${getAssetUrl(activeMeta.portrait, true)}" alt="${escapeHtml(activeMeta.fullName)}" />
                    <div>
                      <span class="ode-scroll-char">${escapeHtml(activeMeta.fullName)}</span>
                      <h4 class="ode-scroll-title">✦ ${escapeHtml(cleanGameMarkup(activeOde.name, char.id))} ✦</h4>
                    </div>
                  </div>
                  <p class="cone-passive-desc ode-scroll-desc">${formatParameterizedDesc(activeOde.desc, activeOde.params, targetIdx, char.id)}</p>
                </div>
              </div>
            `;
          } else {
            const targetIdx =
              activeTab.type === 'Normal'
                ? Math.min(5, (activeTab.params?.length || 1) - 1)
                : Math.min(9, (activeTab.params?.length || 1) - 1);

            detailSectionHtml = `
              <div class="eidolon-detail">
                <div class="eidolon-detail-head">
                  <div>
                    <span class="piece-slot-label">${escapeHtml(cleanGameMarkup(activeTab.type_text || activeTab.type || 'Habilidade', char.id))}</span>
                    <h4 class="cone-passive-title" style="margin:2px 0 0;">${escapeHtml(cleanGameMarkup(activeTab.name, char.id))}</h4>
                  </div>
                </div>
                <p class="cone-passive-desc" style="margin-top:8px;">${formatParameterizedDesc(activeTab.desc, activeTab.params, targetIdx, char.id)}</p>
              </div>
            `;
          }

          skillsHtml = `
            <div class="drawer-box">
              <div class="skill-tabs" role="tablist">
                ${displayTabs
                  .map(
                    (sk, idx) => `
                      <button class="e-tab ${idx === selectedSkillIdx ? 'is-active' : ''} ${sk.isOdeGroup ? 'e-tab-ode' : ''}" data-skill-tab="${idx}" type="button" title="${escapeHtml(cleanGameMarkup(sk.type_text || sk.name, char.id))}">
                        ${sk.icon ? `<img src="${getAssetUrl(sk.icon)}" data-fallback="${getAssetUrl(sk.icon, true)}" alt="" loading="lazy" />` : ''}
                        <span>${sk.isOdeGroup ? `Odes (${sk.odes.length})` : escapeHtml(shortSkillLabel(sk.type_text, sk.type))}</span>
                      </button>
                    `
                  )
                  .join('')}
              </div>
              ${detailSectionHtml}
            </div>
          `;
        }
      }

      let eidolonsHtml = `
        <div class="drawer-box">
          <p class="muted" style="margin:0;">Carregando Eidolons...</p>
        </div>
      `;
      if (ranksData) {
        const charRanks = (char.ranks || [])
          .map((rid) => ranksData[rid])
          .filter(Boolean)
          .sort((a, b) => (a.rank || 0) - (b.rank || 0));

        const activeRankObj = charRanks.find((r) => r.rank === selectedEidolonTab) || charRanks[0];

        if (charRanks.length) {
          eidolonsHtml = `
            <div class="drawer-box">
              <div class="eidolon-tabs" role="tablist">
                ${charRanks
                  .map((r) => {
                    const unlocked = isOwned && r.rank <= ownedEidolon;
                    return `
                      <button class="e-tab ${r.rank === activeRankObj.rank ? 'is-active' : ''} ${unlocked ? 'is-unlocked' : ''}" data-e-tab="${r.rank}" type="button" title="${escapeHtml(cleanGameMarkup(r.name, char.id))}">
                        ${r.icon ? `<img src="${getAssetUrl(r.icon)}" data-fallback="${getAssetUrl(r.icon, true)}" alt="" loading="lazy" />` : ''}
                        <span>E${r.rank}</span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
              <div class="eidolon-detail">
                <div class="eidolon-detail-head">
                  <h4 class="cone-passive-title" style="margin:0;">E${activeRankObj.rank} • ${escapeHtml(cleanGameMarkup(activeRankObj.name, char.id))}</h4>
                  ${isOwned && activeRankObj.rank <= ownedEidolon ? '<span class="badge-vault has-items">Desbloqueado</span>' : ''}
                </div>
                <p class="cone-passive-desc" style="margin-top:8px;">${highlightGameText(activeRankObj.desc || '', char.id)}</p>
              </div>
            </div>
          `;
        }
      }

      const eButtons = [0, 1, 2, 3, 4, 5, 6]
        .map(
          (e) =>
            `<button class="s-btn ${ownedEidolon === e ? 'is-active' : ''}" data-set-e="${e}" type="button">E${e}</button>`
        )
        .join('');

      const bodyHtml = `
        <div class="char-drawer-hero">
          <img class="char-drawer-art" src="${getAssetUrl(char.preview || char.icon)}" data-fallback="${getAssetUrl(char.icon, true)}" alt="${escapeHtml(char.displayName)}" />
          <div class="char-stats-grid">
            <div class="stat-pill"><span>PV (Nv.80)</span><strong>${char.stats80.hp}</strong></div>
            <div class="stat-pill"><span>ATQ (Nv.80)</span><strong>${char.stats80.atk}</strong></div>
            <div class="stat-pill"><span>DEF (Nv.80)</span><strong>${char.stats80.def}</strong></div>
            <div class="stat-pill"><span>VEL Base</span><strong>${char.stats80.spd}</strong></div>
            <div class="stat-pill"><span>Energia</span><strong>${char.maxSp || '—'}</strong></div>
            <div class="stat-pill"><span>Elemento</span><strong style="font-size:0.86rem;">${escapeHtml(elObj?.name || char.element)}</strong></div>
          </div>
        </div>

        <div>
          <h3 class="drawer-section-title">Na Sua Conta</h3>
          <div class="drawer-box ownership-box">
            <div class="ownership-row">
              <button class="btn-chip ${isOwned ? 'is-active' : ''}" id="btn-toggle-char-owned" type="button">
                ${isOwned ? '✓ Possuo na conta' : '+ Marcar na minha conta'}
              </button>
              ${isOwned ? `<span class="badge-vault has-items">Nv. 80 • E${ownedEidolon}</span>` : ''}
            </div>
            ${
              isOwned
                ? `
                  <div>
                    <div class="filter-group-label" style="margin-bottom:6px;">Eidolon</div>
                    <div class="superimpose-tabs" style="margin-bottom:0;">${eButtons}</div>
                  </div>
                  <input type="text" class="ownership-note-input" id="input-char-profile" value="${escapeHtml(ownedProfile)}" placeholder="Perfil de estilo (ex: Mydei Lento, Suporte 160 VEL, Hypercarry)..." />
                `
                : '<p class="muted" style="margin:0;">Marque para registrar seu Eidolon (E0–E6) e definir um perfil de build para a Bancada.</p>'
            }
          </div>
        </div>

        ${sigHtml}

        ${ruleHtml}

        ${prosConsHtml}

        <div>
          <h3 class="drawer-section-title">Habilidades do Kit</h3>
          ${skillsHtml}
        </div>

        <div>
          <h3 class="drawer-section-title">Eidolons (E1–E6)</h3>
          ${eidolonsHtml}
        </div>
      `;

      openDrawer({
        icon: getAssetUrl(char.icon),
        iconFallback: getAssetUrl(char.icon, true),
        eyebrow: `${'★'.repeat(char.rarity)} • ${elObj?.name || char.element} • ${pathObj?.name || char.path}`,
        title: char.displayName,
        bodyHtml,
        onMounted: (bodyEl) => {
          bodyEl.querySelector('#btn-toggle-char-owned')?.addEventListener('click', () => {
            if (isOwned) {
              setOwnedChar(char.id, null);
            } else {
              setOwnedChar(char.id, { owned: true, eidolon: 0, level: 80, styleProfile: '' });
            }
            renderBody();
          });

          bodyEl.querySelectorAll('[data-set-e]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const nextE = Number(btn.dataset.setE);
              setOwnedChar(char.id, { ...currentOwned, owned: true, eidolon: nextE });
              renderBody();
            });
          });

          bodyEl.querySelector('#input-char-profile')?.addEventListener('change', (e) => {
            setOwnedChar(char.id, { ...currentOwned, owned: true, styleProfile: e.target.value });
          });

          bodyEl.querySelector('#btn-open-sig-cone')?.addEventListener('click', () => {
            if (sigConeId && typeof openConeById === 'function') {
              openConeById(sigConeId);
            }
          });

          bodyEl.querySelectorAll('[data-skill-tab]').forEach((btn) => {
            btn.addEventListener('click', () => {
              selectedSkillIdx = Number(btn.dataset.skillTab);
              renderBody();
            });
          });

          bodyEl.querySelectorAll('[data-select-ode]').forEach((btn) => {
            btn.addEventListener('click', () => {
              selectedOdeIdx = Number(btn.dataset.selectOde) || 0;
              renderBody();
            });
          });

          bodyEl.querySelectorAll('[data-e-tab]').forEach((btn) => {
            btn.addEventListener('click', () => {
              selectedEidolonTab = Number(btn.dataset.eTab);
              renderBody();
            });
          });
        }
      });
    };

    renderBody();

    if (!ranksData || !skillsData) {
      const [r, s] = await Promise.all([ensureRanksLoaded(), ensureSkillsLoaded()]);
      ranksData = r;
      skillsData = s;
      renderBody();
    }
  }

  function closeFilterPanel() {
    filterPanel.hidden = true;
    filterBtn.setAttribute('aria-expanded', 'false');
    syncFilterUI();
  }

  elementFiltersEl.addEventListener('click', (e) => {
    const opt = e.target.closest('[data-roster-element]');
    if (!opt) return;
    activeElement = opt.dataset.rosterElement;
    render();
  });

  pathFiltersEl.addEventListener('click', (e) => {
    const opt = e.target.closest('[data-roster-path]');
    if (!opt) return;
    activePath = opt.dataset.rosterPath;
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
    const rOpt = e.target.closest('[data-roster-rarity]');
    if (rOpt) {
      activeRarity = rOpt.dataset.rosterRarity;
      render();
      return;
    }
    const oOpt = e.target.closest('[data-roster-owned]');
    if (oOpt) {
      ownedFilter = oOpt.dataset.rosterOwned;
      render();
      return;
    }
    const sOpt = e.target.closest('[data-roster-sort]');
    if (sOpt) {
      sortMode = sOpt.dataset.rosterSort;
      render();
    }
  });

  document.getElementById('btn-roster-filters-reset')?.addEventListener('click', () => {
    activeRarity = 'all';
    ownedFilter = 'all';
    sortMode = 'name';
    render();
  });

  document.getElementById('btn-roster-filters-close')?.addEventListener('click', closeFilterPanel);

  activeChipsEl.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-clear-roster-chip]');
    if (!chip) return;
    const key = chip.dataset.clearRosterChip;
    if (key === 'rarity') activeRarity = 'all';
    if (key === 'owned') ownedFilter = 'all';
    if (key === 'sort') sortMode = 'name';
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
    const card = e.target.closest('.char-card');
    if (card) showCharDrawer(card.dataset.charId);
  });

  function hydrateFromCompact(compact) {
    elementsMap = new Map(compact.elements.map((e) => [e.id, e]));
    pathsMap = new Map(compact.paths.map((p) => [p.id, p]));
    allChars = compact.characters
      .filter((c) => !isMaleTrailblazer(c.id))
      .map((c) => {
        const elName = elementsMap.get(c.element)?.name || c.element || '';
        const pathName = pathsMap.get(c.path)?.name || c.path || '';
        const rule = charRules[c.id];
        const groupObj = rule?.group ? charGroups[rule.group] : null;
        const extraTags = [
          ...(groupObj ? [groupObj.label, groupObj.badge] : []),
          ...(rule?.role ? [rule.role] : []),
          ...(rule?.subtypes || []),
          ...(rule?.scaling || []),
          ...(rule?.secondaryScaling || [])
        ];
        const displayName = resolveDisplayName(c, pathName);
        const numericId = Number(c.id);
        const sortKey = numericId >= 8000 ? 900 + (numericId - 8000) : numericId;

        return {
          ...c,
          displayName,
          sortKey,
          searchable: normalizeText([displayName, c.name, elName, pathName, ...extraTags].join(' '))
        };
      });
    loaded = true;
    buildQuickFilterBars();
    render();
  }

  async function load({ forceRefresh = false } = {}) {
    if (loaded && !forceRefresh) {
      render();
      return { totalChars: allChars.length };
    }
    if (loadPromise && !forceRefresh) return loadPromise;

    loadPromise = (async () => {
      const localPromises = Promise.all([
        loadLocalJson('./data/signature_cones.json').catch(() => ({ byCharacter: {} })),
        loadLocalJson('./data/character_rules.json').catch(() => ({ groups: {}, characters: {} })),
        loadLocalJson('./data/pros_cons_1.json').catch(() => ({ characters: {} })),
        loadLocalJson('./data/pros_cons_2.json').catch(() => ({ characters: {} }))
      ]);

      if (!forceRefresh) {
        const cached = readCompactCache('roster');
        if (cached && Array.isArray(cached.characters) && cached.characters.length) {
          const [sigObj, rulesObj, pc1, pc2] = await localPromises;
          signatureCones = sigObj.byCharacter || {};
          charGroups = rulesObj.groups || {};
          charRules = rulesObj.characters || {};
          prosConsMap = { ...(pc1.characters || {}), ...(pc2.characters || {}) };
          hydrateFromCompact(cached);
          return { totalChars: allChars.length };
        }
      }

      renderSkeletons();
      setStatus('Carregando catálogo do Elenco...');
      try {
        const [charsObj, promosObj, elementsObj, pathsObj, [sigObj, rulesObj, pc1, pc2]] = await Promise.all([
          fetchCatalogJson('index_new/pt/characters.json'),
          fetchCatalogJson('index_new/pt/character_promotions.json'),
          fetchCatalogJson('index_new/pt/elements.json'),
          fetchCatalogJson('index_new/pt/paths.json'),
          localPromises
        ]);

        signatureCones = sigObj.byCharacter || {};
        charGroups = rulesObj.groups || {};
        charRules = rulesObj.characters || {};
        prosConsMap = { ...(pc1.characters || {}), ...(pc2.characters || {}) };

        const elements = Object.values(elementsObj || {})
          .filter((e) => e && e.id)
          .map((e) => ({
            id: e.id,
            name: e.name || e.id,
            color: e.color || '#ffffff',
            icon: e.icon || ''
          }));

        const paths = Object.values(pathsObj || {})
          .filter((p) => p && p.id)
          .map((p) => ({
            id: p.id,
            name: p.name || p.text || p.id,
            icon: p.icon || ''
          }));

        const characters = Object.values(charsObj || {})
          .filter((c) => c && c.id && c.name && !isMaleTrailblazer(c.id))
          .map((c) => ({
            id: String(c.id),
            name: c.name,
            rarity: Number(c.rarity) || 4,
            element: c.element || '',
            path: c.path || '',
            maxSp: Number(c.max_sp) || 0,
            icon: c.icon || '',
            preview: c.preview || '',
            ranks: Array.isArray(c.ranks) ? c.ranks : [],
            skills: Array.isArray(c.skills) ? c.skills : [],
            stats80: computeCharLevel80Stats(promosObj?.[c.id])
          }));

        const compact = { elements, paths, characters };
        writeCompactCache('roster', compact);
        hydrateFromCompact(compact);
        return { totalChars: allChars.length };
      } catch (err) {
        gridEl.innerHTML = '';
        setStatus(`Não foi possível carregar o Elenco agora (${err.message}).`, true, true);
        return { totalChars: 0 };
      } finally {
        loadPromise = null;
      }
    })();

    return loadPromise;
  }

  return { load, render, isLoaded: () => loaded };
}
