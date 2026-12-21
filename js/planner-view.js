import { GROUPS } from './synergy-rules.js?v=33';
import { ATTACKS } from './equipment.js?v=33';
import { bindImageFallbacks, getAssetUrl } from './data-loader.js?v=33';
import { loadCatalog } from './catalog-resolver.js?v=33';
import { ID, EX_MATERIAL } from './engine-contract.js?v=33';
import { LABELS } from './coverage.js?v=33';
import { cleanGameMarkup, escapeHtml, highlightGameText } from './text-format.js?v=33';
import {
  createDefaultTeam,
  createEmptySlot,
  createMydeiRealTeam,
  evaluateTeam,
  getSetBonusSummary
} from './planner-engine.js?v=33';

const ELEMENT_CLASS_MAP = {
  Physical: 'hsr-fisico-destaque',
  Fire: 'hsr-fogo-destaque',
  Ice: 'hsr-gelo-destaque',
  Thunder: 'hsr-raio-destaque',
  Wind: 'hsr-vento-destaque',
  Quantum: 'hsr-quantico-destaque',
  Imaginary: 'hsr-imaginario-destaque'
};

const ELEMENT_DMG_META = {
  Physical: { label: 'Dano Físico / Geral', icon: 'icon/property/IconPhysicalAddedRatio.png' },
  Fire: { label: 'Dano Fogo / Geral', icon: 'icon/property/IconFireAddedRatio.png' },
  Ice: { label: 'Dano Gelo / Geral', icon: 'icon/property/IconIceAddedRatio.png' },
  Thunder: { label: 'Dano Raio / Geral', icon: 'icon/property/IconThunderAddedRatio.png' },
  Wind: { label: 'Dano Vento / Geral', icon: 'icon/property/IconWindAddedRatio.png' },
  Quantum: { label: 'Dano Quânt. / Geral', icon: 'icon/property/IconQuantumAddedRatio.png' },
  Imaginary: { label: 'Dano Imag. / Geral', icon: 'icon/property/IconImaginaryAddedRatio.png' }
};

function getStatRowsMeta(element) {
  const elemMeta = ELEMENT_DMG_META[element] || {
    label: 'Bônus de Dano',
    icon: 'icon/property/IconImaginaryAddedRatio.png'
  };
  return [
    { key: 'hp', label: 'PV', icon: 'icon/property/IconMaxHP.png', suffix: '', step: '1' },
    { key: 'atk', label: 'ATQ', icon: 'icon/property/IconAttack.png', suffix: '', step: '1' },
    { key: 'def', label: 'DEF', icon: 'icon/property/IconDefence.png', suffix: '', step: '1' },
    { key: 'spd', label: 'VEL', icon: 'icon/property/IconSpeed.png', suffix: '', step: '0.1' },
    { key: 'critRate', label: 'Chance de CRIT', icon: 'icon/property/IconCriticalChance.png', suffix: '%', step: '0.1' },
    { key: 'critDmg', label: 'Dano CRIT', icon: 'icon/property/IconCriticalDamage.png', suffix: '%', step: '0.1' },
    { key: 'breakEffect', label: 'Efeito de Quebra', icon: 'icon/property/IconBreakUp.png', suffix: '%', step: '0.1' },
    { key: 'err', label: 'Reg. de Energia', icon: 'icon/property/IconEnergyRecovery.png', suffix: '%', step: '0.1' },
    { key: 'ehr', label: 'Acerto de Efeito', icon: 'icon/property/IconStatusProbability.png', suffix: '%', step: '0.1' },
    { key: 'effRes', label: 'RES a Efeito', icon: 'icon/property/IconStatusResistance.png', suffix: '%', step: '0.1' },
    { key: 'elemDmg', label: elemMeta.label, icon: elemMeta.icon, suffix: '%', step: '0.1' }
  ];
}

function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function isMaleTrailblazer(id) {
  const num = Number(id);
  return num >= 8000 && num < 9000 && num % 2 === 1;
}

function resolveCharDisplayName(c, pathName) {
  const raw = String(c.name || '');
  if (raw.includes('{NICKNAME}')) {
    return pathName ? `Desbravadora (${pathName.replace(/^A\s+/i, '')})` : 'Desbravadora';
  }
  return raw;
}

function fmtNum(val) {
  return Number(val || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

export function createPlannerController({
  getAccount,
  persistAccount,
  openDrawer,
  closeDrawer
}) {
  let catalog;
  let loaded = false;
  let loadPromise = null;

  let charsList = [];
  let charsMap = new Map();
  let elementsMap = new Map();
  let pathsMap = new Map();
  let conesList = [];
  let conesMap = new Map();
  let relicsList = [];
  let relicsMap = new Map();

  let signatureCones = {};
  let charRules = {};
  let coneRules = {};
  let relicRules = {};

  let activeTeamId = null;
  let pinnedBaseline = null;
  let floatingSlotIdx = null;
  let lastEvalResult = null;

  const teamBarEl = document.getElementById('planner-team-bar');
  const conflictsEl = document.getElementById('planner-conflicts');
  const benchEl = document.getElementById('planner-bench');
  const interactionsEl = document.getElementById('planner-interactions');
  const summaryEl = document.getElementById('planner-summary');
  const statusEl = document.getElementById('planner-status');
  const floatWinEl = document.getElementById('planner-stats-float');
  const hoverTipEl = document.getElementById('planner-stat-tooltip');

  function setStatus(message = '', isError = false) {
    if (!statusEl) return;
    if (!message) {
      statusEl.hidden = true;
      statusEl.innerHTML = '';
      return;
    }
    statusEl.hidden = false;
    statusEl.classList.toggle('is-error', isError);
    statusEl.innerHTML = `<span>${escapeHtml(message)}</span>`;
  }

  function ensureTeams() {
    const account = getAccount();
    let mutated = false;
    if (!Array.isArray(account.teams) || !account.teams.length) {
      account.teams = [createMydeiRealTeam()];
      mutated = true;
    }
    const seenIds = new Set();
    account.teams.forEach((t, idx) => {
      if (!t.id || seenIds.has(String(t.id))) {
        t.id = `team_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
        mutated = true;
      } else if (typeof t.id !== 'string') {
        t.id = String(t.id);
        mutated = true;
      }
      seenIds.add(t.id);
      if (!t.enemy) t.enemy = { level: 95, res: 0, broken: false };
      if (!t.teamMode) t.teamMode = 'hypercarry';
    });
    if (mutated) persistAccount();

    if (!activeTeamId || !account.teams.some((t) => String(t.id) === String(activeTeamId))) {
      activeTeamId = account.teams[0].id;
    }
    return account.teams;
  }

  function getActiveTeam() {
    const teams = ensureTeams();
    return teams.find((t) => String(t.id) === String(activeTeamId)) || teams[0];
  }

  function saveAndRender() {
    persistAccount();
    render();
  }

  function closeFloatingWindow() {
    if (floatingSlotIdx === null) return;
    floatingSlotIdx = null;
    if (floatWinEl) {
      floatWinEl.hidden = true;
      floatWinEl.innerHTML = '';
    }
    hideHoverTooltip();
    if (lastEvalResult) renderBench(lastEvalResult);
  }

  function hideHoverTooltip() {
    if (!hoverTipEl) return;
    hoverTipEl.hidden = true;
    hoverTipEl.innerHTML = '';
  }

  function positionTooltip(clientX, clientY) {
    if (!hoverTipEl || hoverTipEl.hidden) return;
    const pad = 14;
    const rect = hoverTipEl.getBoundingClientRect();
    let left = (clientX || window.innerWidth / 2) + 14;
    let top = (clientY || window.innerHeight / 2) + 14;
    if (left + rect.width > window.innerWidth - pad) {
      left = Math.max(pad, (clientX || window.innerWidth / 2) - rect.width - 14);
    }
    if (top + rect.height > window.innerHeight - pad) {
      top = Math.max(pad, window.innerHeight - rect.height - pad);
    }
    hoverTipEl.style.left = `${left}px`;
    hoverTipEl.style.top = `${top}px`;
  }

  function showStatTooltip(slotIdx, statKey, clientX, clientY) {
    if (!hoverTipEl || !lastEvalResult) return;
    const s = lastEvalResult.slots[slotIdx];
    if (!s || !s.char) return;
    const rowsMeta = getStatRowsMeta(s.char.element);
    const meta = rowsMeta.find((m) => m.key === statKey);
    if (!meta) return;

    const sources = s.statSources?.[statKey] || [];
    const extraNote =
      statKey === 'critRate' && s.critCappedNatural
        ? '<div class="tip-note">Teto de 100% atingido naturalmente (5% base + 100% do Rastro). Não invista em substatus de Chance de CRIT.</div>'
        : statKey === 'critRate' && s.combat.critRate > 100.5 && !s.critCappedNatural
          ? `<div class="tip-note is-warn">⚠ Acima do teto de 100% (+${(s.combat.critRate - (s.naturalCap ? 105 : 100)).toFixed(1)} p.p. desperdiçado).</div>`
          : '';

    hoverTipEl.innerHTML = `
      <div class="tip-head">
        <div class="tip-title-icon">
          <img src="${getAssetUrl(meta.icon)}" data-fallback="${getAssetUrl(meta.icon, true)}" alt="" />
          <strong>${escapeHtml(s.char.displayName)} • ${escapeHtml(meta.label)}</strong>
        </div>
        <span>${fmtNum(s.build[statKey])}${meta.suffix} → ${fmtNum(s.combat[statKey])}${meta.suffix}</span>
      </div>
      ${
        sources.length
          ? `<ul class="tip-list">${sources
              .map(
                (src) => `
                  <li>
                    <span class="tip-scope is-${escapeHtml(src.scope)}">${escapeHtml(src.ownerName || src.scope)}</span>
                    <span><strong>${escapeHtml(src.source)}</strong>: ${escapeHtml(src.effect)}</span>
                  </li>
                `
              )
              .join('')}</ul>`
          : '<div class="tip-empty">Sem bônus adicionais ativos além da ficha.</div>'
      }
      ${extraNote}
    `;
    hoverTipEl.hidden = false;
    bindImageFallbacks(hoverTipEl);
    positionTooltip(clientX, clientY);
  }

  function showSetTooltip(setId, clientX, clientY) {
    if (!hoverTipEl || !setId) return;
    const info = getSetBonusSummary(setId, relicRules, relicsMap);
    if (!info) return;

    hoverTipEl.innerHTML = `
      <div class="tip-head">
        <strong>${escapeHtml(info.name)}</strong>
        ${info.stackKey ? '<span class="badge-warn-mini">Não acumula</span>' : ''}
      </div>
      ${
        info.lines.length
          ? `<ul class="tip-list">${info.lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>`
          : ''
      }
      <div class="tip-empty" style="margin-top:6px;">${escapeHtml(info.engineNote)}</div>
    `;
    hoverTipEl.hidden = false;
    positionTooltip(clientX, clientY);
  }

  function renderFloatingStatsWindow(evalResult) {
    if (!floatWinEl) return;
    if (floatingSlotIdx === null) {
      floatWinEl.hidden = true;
      floatWinEl.innerHTML = '';
      return;
    }

    const s = evalResult.slots[floatingSlotIdx];
    if (!s || !s.char) {
      floatingSlotIdx = null;
      floatWinEl.hidden = true;
      floatWinEl.innerHTML = '';
      return;
    }

    const rowsMeta = getStatRowsMeta(s.char.element);
    const otherLayers = s.statSources?.other || [];
    const activeStatGroups = rowsMeta
      .map((m) => ({
        meta: m,
        sources: s.statSources?.[m.key] || []
      }))
      .filter((g) => g.sources.length > 0);

    floatWinEl.hidden = false;
    floatWinEl.innerHTML = `
      <div class="float-win-header">
        <div class="float-win-title-group">
          <img src="${getAssetUrl(s.char.icon)}" data-fallback="${getAssetUrl(s.char.icon, true)}" alt="" />
          <div>
            <span class="drawer-eyebrow">CAMADAS DE DANO, BUFFS &amp; DEBUFFS ATIVOS</span>
            <h3 class="float-win-title">${escapeHtml(s.char.displayName)} <small>E${Number(s.slot.eidolon)}</small></h3>
          </div>
        </div>
        <div class="float-slot-switch">
          ${evalResult.slots
            .filter((sl) => sl.char)
            .map(
              (sl) => `
                <button class="float-slot-btn ${sl.index === s.index ? 'is-active' : ''}" data-float-slot="${sl.index}" type="button">
                  ${escapeHtml(sl.char.displayName.split(' ')[0])}
                </button>
              `
            )
            .join('')}
          <button class="icon-close" id="btn-close-float-stats" type="button" aria-label="Fechar janela flutuante">&times;</button>
        </div>
      </div>

      <div class="float-win-body float-win-body-compact">
        <div class="float-sources-panel">
          <div class="float-sources-head">
            <strong>Camadas de Dano &amp; Debuffs no Alvo</strong>
            <span>${otherLayers.length} ${otherLayers.length === 1 ? 'efeito' : 'efeitos'}</span>
          </div>
          ${
            otherLayers.length
              ? `<ul class="float-source-list">${otherLayers
                  .map(
                    (o) => `
                      <li>
                        <span class="tip-scope is-${escapeHtml(o.scope)}">${escapeHtml(o.ownerName || o.scope)}</span>
                        <div>
                          <strong>${escapeHtml(o.source)}</strong>
                          <span>${escapeHtml(o.effect)}</span>
                        </div>
                      </li>
                    `
                  )
                  .join('')}</ul>`
              : '<p class="muted" style="margin:0;font-size:0.8rem;">Nenhuma camada de dano ou debuff extra ativa.</p>'
          }
        </div>

        <div class="float-sources-panel">
          <div class="float-sources-head">
            <strong>Buffs de Atributos Recebidos</strong>
            <span>${activeStatGroups.length} ${activeStatGroups.length === 1 ? 'atributo' : 'atributos'}</span>
          </div>
          ${
            activeStatGroups.length
              ? `<div class="float-stat-groups">${activeStatGroups
                  .map(
                    ({ meta, sources }) => `
                      <div class="float-stat-group">
                        <div class="float-stat-group-title">
                          <img class="p-stat-icon" src="${getAssetUrl(meta.icon)}" data-fallback="${getAssetUrl(meta.icon, true)}" alt="" />
                          <strong>${escapeHtml(meta.label)}</strong>
                          <span class="float-stat-group-delta">${fmtNum(s.build[meta.key])}${meta.suffix} → ${fmtNum(s.combat[meta.key])}${meta.suffix}</span>
                        </div>
                        <ul class="float-source-list">
                          ${sources
                            .map(
                              (src) => `
                                <li>
                                  <span class="tip-scope is-${escapeHtml(src.scope)}">${escapeHtml(src.ownerName || src.scope)}</span>
                                  <div>
                                    <strong>${escapeHtml(src.source)}</strong>
                                    <span>${escapeHtml(src.effect)}</span>
                                  </div>
                                </li>
                              `
                            )
                            .join('')}
                        </ul>
                      </div>
                    `
                  )
                  .join('')}</div>`
              : '<p class="muted" style="margin:0;font-size:0.8rem;">Nenhum bônus de atributo ativo além da ficha.</p>'
          }
        </div>
      </div>
    `;
    bindImageFallbacks(floatWinEl);
  }

  function openCharPicker(slotIdx) {
    const team = getActiveTeam();
    const usedIds = new Set(
      team.slots.map((s, i) => (i !== slotIdx && s.charId ? String(s.charId) : null)).filter(Boolean)
    );
    const ownedChars = getAccount()?.characters || {};
    let query = '';
    let onlyOwned = false;

    const renderPicker = (bodyEl) => {
      const q = normalizeText(query.trim());
      const filtered = charsList
        .filter((c) => !onlyOwned || Boolean(ownedChars[c.id]?.owned))
        .filter((c) => !q || c.searchable.includes(q))
        .sort((a, b) => {
          const aOwned = ownedChars[a.id]?.owned ? 1 : 0;
          const bOwned = ownedChars[b.id]?.owned ? 1 : 0;
          if (bOwned !== aOwned) return bOwned - aOwned;
          return a.displayName.localeCompare(b.displayName, 'pt-BR');
        });

      const listEl = bodyEl.querySelector('#picker-results');
      if (!listEl) return;

      listEl.innerHTML = filtered.length
        ? filtered
            .map((c) => {
              const elObj = elementsMap.get(c.element);
              const pathObj = pathsMap.get(c.path);
              const owned = ownedChars[c.id];
              const isUsed = usedIds.has(c.id);
              return `
                <button class="picker-item ${isUsed ? 'is-used' : ''}" data-pick-char="${c.id}" type="button" ${isUsed ? 'disabled' : ''}>
                  <img class="picker-avatar picker-avatar-square" src="${getAssetUrl(c.icon)}" data-fallback="${getAssetUrl(c.icon, true)}" alt="" loading="lazy" />
                  <div class="picker-meta">
                    <div class="picker-name-row">
                      <strong>${escapeHtml(c.displayName)}</strong>
                      ${owned?.owned ? `<span class="badge-vault has-items">E${owned.eidolon}</span>` : ''}
                      ${isUsed ? '<span class="badge-vault">Na bancada</span>' : ''}
                    </div>
                    <span class="picker-sub">
                      ${escapeHtml(elObj?.name || c.element)} • ${escapeHtml((pathObj?.name || c.path).replace(/^A\s+/i, ''))}
                    </span>
                  </div>
                </button>
              `;
            })
            .join('')
        : '<p class="muted" style="padding:12px 0;">Nenhum personagem encontrado.</p>';
      bindImageFallbacks(listEl);
    };

    openDrawer({
      icon: './assets/icon.svg',
      eyebrow: `SLOT ${slotIdx + 1} • BANCADA`,
      title: 'Escolher Personagem',
      bodyHtml: `
        <div class="picker-controls">
          <label class="search-box" style="max-width:none;">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>
            <input type="search" id="picker-search" placeholder="Buscar personagem, elemento ou caminho..." autocomplete="off" />
          </label>
          <button class="btn-chip" id="picker-toggle-owned" type="button">Apenas minha conta</button>
        </div>
        <div class="picker-list" id="picker-results"></div>
      `,
      onMounted: (bodyEl) => {
        const searchEl = bodyEl.querySelector('#picker-search');
        const ownedBtn = bodyEl.querySelector('#picker-toggle-owned');
        searchEl?.addEventListener('input', (e) => {
          query = e.target.value;
          renderPicker(bodyEl);
        });
        ownedBtn?.addEventListener('click', () => {
          onlyOwned = !onlyOwned;
          ownedBtn.classList.toggle('is-active', onlyOwned);
          renderPicker(bodyEl);
        });
        bodyEl.querySelector('#picker-results')?.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-pick-char]');
          if (!btn || btn.disabled) return;
          const charId = btn.dataset.pickChar;
          const owned = ownedChars[charId];
          const sigId = signatureCones[charId] || null;
          const ownedCones = getAccount()?.cones || {};
          const defaultS = sigId && ownedCones[sigId]?.owned ? ownedCones[sigId].superimpose : 1;

          team.slots[slotIdx] = {
            ...createEmptySlot(),
            charId,
            eidolon: owned?.owned ? owned.eidolon : 0,
            exEidolon: owned?.exEidolon ?? false,
            variant: owned?.variant,
            coneId: sigId,
            superimpose: defaultS
          };
          closeDrawer();
          saveAndRender();
        });
        renderPicker(bodyEl);
        searchEl?.focus();
      }
    });
  }

  function openConePicker(slotIdx) {
    const team = getActiveTeam();
    const slot = team.slots[slotIdx];
    const char = slot.charId ? charsMap.get(String(slot.charId)) : null;
    if (!char) return;

    const sigId = signatureCones[char.id] || null;
    const ownedCones = getAccount()?.cones || {};
    let query = '';
    let onlySamePath = true;

    const renderPicker = (bodyEl) => {
      const q = normalizeText(query.trim());
      const filtered = conesList
        .filter((c) => !onlySamePath || c.path === char.path)
        .filter((c) => !q || c.searchable.includes(q))
        .sort((a, b) => {
          if (a.id === sigId) return -1;
          if (b.id === sigId) return 1;
          const aOwned = ownedCones[a.id]?.owned ? 1 : 0;
          const bOwned = ownedCones[b.id]?.owned ? 1 : 0;
          if (bOwned !== aOwned) return bOwned - aOwned;
          if (b.rarity !== a.rarity) return b.rarity - a.rarity;
          return a.name.localeCompare(b.name, 'pt-BR');
        });

      const listEl = bodyEl.querySelector('#picker-results');
      if (!listEl) return;

      listEl.innerHTML = [
        `<button class="picker-item" data-pick-cone="" type="button">
          <div class="picker-meta"><strong>Remover Cone de Luz</strong><span class="picker-sub">Deixar slot sem cone</span></div>
        </button>`,
        ...filtered.map((c) => {
          const isSig = c.id === sigId;
          const owned = ownedCones[c.id];
          const cRule = coneRules[c.id];
          return `
            <button class="picker-item ${isSig ? 'is-signature' : ''}" data-pick-cone="${c.id}" type="button">
              <img class="picker-cone-img" src="${getAssetUrl(c.icon)}" data-fallback="${getAssetUrl(c.icon, true)}" alt="" loading="lazy" />
              <div class="picker-meta">
                <div class="picker-name-row">
                  <strong>${escapeHtml(c.name)}</strong>
                  ${isSig ? '<span class="badge-brain">Assinatura</span>' : ''}
                  ${owned?.owned ? `<span class="badge-vault has-items">S${owned.superimpose}</span>` : `<span class="star-${c.rarity}" style="font-size:0.7rem;">${c.rarity}★</span>`}
                </div>
                <span class="picker-sub">
                  PV ${fmtNum(c.stats80.hp)} • ATQ ${fmtNum(c.stats80.atk)} • DEF ${fmtNum(c.stats80.def)}
                  ${cRule?.stackKey ? ' • ⚠ Não acumula' : ''}
                </span>
              </div>
            </button>
          `;
        })
      ].join('');
      bindImageFallbacks(listEl);
    };

    openDrawer({
      icon: getAssetUrl(char.icon),
      iconFallback: getAssetUrl(char.icon, true),
      eyebrow: `CONE DE LUZ • ${char.displayName.toUpperCase()}`,
      title: 'Escolher Cone de Luz',
      bodyHtml: `
        <div class="picker-controls">
          <label class="search-box" style="max-width:none;">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>
            <input type="search" id="picker-search" placeholder="Buscar cone por nome ou passiva..." autocomplete="off" />
          </label>
          <button class="btn-chip is-active" id="picker-toggle-path" type="button">Mesmo Caminho</button>
        </div>
        <div class="picker-list" id="picker-results"></div>
      `,
      onMounted: (bodyEl) => {
        const searchEl = bodyEl.querySelector('#picker-search');
        const pathBtn = bodyEl.querySelector('#picker-toggle-path');
        searchEl?.addEventListener('input', (e) => {
          query = e.target.value;
          renderPicker(bodyEl);
        });
        pathBtn?.addEventListener('click', () => {
          onlySamePath = !onlySamePath;
          pathBtn.classList.toggle('is-active', onlySamePath);
          renderPicker(bodyEl);
        });
        bodyEl.querySelector('#picker-results')?.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-pick-cone]');
          if (!btn) return;
          const coneId = btn.dataset.pickCone || null;
          slot.coneId = coneId;
          slot.moonBranch = '';
          slot.superimpose = coneId && ownedCones[coneId]?.owned ? ownedCones[coneId].superimpose : 1;
          closeDrawer();
          saveAndRender();
        });
        renderPicker(bodyEl);
        searchEl?.focus();
      }
    });
  }

  function openRelicPicker(slotIdx, targetField) {
    const team = getActiveTeam();
    const slot = team.slots[slotIdx];
    const isPlanar = targetField === 'planarId';
    const typeNeeded = isPlanar ? 'planar' : 'cavern';
    const titleLabel =
      targetField === 'planarId'
        ? 'Escolher Ornamento (2p)'
        : targetField === 'relic1Id'
          ? 'Escolher Relíquia Principal (4p ou 2p)'
          : 'Segunda Relíquia (para 2p + 2p)';
    let query = '';

    const renderPicker = (bodyEl) => {
      const q = normalizeText(query.trim());
      const filtered = relicsList
        .filter((s) => s.type === typeNeeded)
        .filter((s) => !q || s.searchable.includes(q))
        .sort((a, b) => {
          const aRule = relicRules[a.id] ? 1 : 0;
          const bRule = relicRules[b.id] ? 1 : 0;
          if (bRule !== aRule) return bRule - aRule;
          return b.numericId - a.numericId;
        });

      const listEl = bodyEl.querySelector('#picker-results');
      if (!listEl) return;

      listEl.innerHTML = [
        `<button class="picker-item" data-pick-relic="" type="button">
          <div class="picker-meta">
            <strong>${targetField === 'relic2Id' ? 'Usar conjunto completo (4p)' : 'Nenhum conjunto'}</strong>
            <span class="picker-sub">${targetField === 'relic2Id' ? 'Mantém 4 peças da Relíquia Principal' : 'Limpar este slot'}</span>
          </div>
        </button>`,
        ...filtered.map((s) => {
          const rRule = relicRules[s.id];
          return `
            <button class="picker-item" data-pick-relic="${s.id}" type="button">
              <img class="picker-avatar picker-avatar-square" src="${getAssetUrl(s.icon)}" data-fallback="${getAssetUrl(s.icon, true)}" alt="" loading="lazy" />
              <div class="picker-meta">
                <div class="picker-name-row">
                  <strong>${escapeHtml(s.name)}</strong>
                  ${rRule ? '<span class="badge-brain">Regra cadastrada</span>' : ''}
                  ${rRule?.stackKey ? '<span class="badge-warn-mini">Não acumula</span>' : ''}
                </div>
                <span class="picker-sub">${escapeHtml(cleanGameMarkup(s.desc?.[0] || '').slice(0,90))}${(s.desc?.[0] || '').length > 90 ? '…' : ''}</span>
              </div>
            </button>
          `;
        })
      ].join('');
      bindImageFallbacks(listEl);
    };

    openDrawer({
      icon: './assets/icon.svg',
      eyebrow: `SLOT ${slotIdx + 1} • EQUIPAMENTO`,
      title: titleLabel,
      bodyHtml: `
        <div class="picker-controls">
          <label class="search-box" style="max-width:none;">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>
            <input type="search" id="picker-search" placeholder="Buscar conjunto ou efeito (ex: VEL, CRIT, Quebra)..." autocomplete="off" />
          </label>
        </div>
        <div class="picker-list" id="picker-results"></div>
      `,
      onMounted: (bodyEl) => {
        const searchEl = bodyEl.querySelector('#picker-search');
        searchEl?.addEventListener('input', (e) => {
          query = e.target.value;
          renderPicker(bodyEl);
        });
        bodyEl.querySelector('#picker-results')?.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-pick-relic]');
          if (!btn) return;
          const val = btn.dataset.pickRelic || null;
          slot[targetField] = val;
          if (targetField === 'relic1Id' && !val) slot.relic2Id = null;
          closeDrawer();
          saveAndRender();
        });
        renderPicker(bodyEl);
        searchEl?.focus();
      }
    });
  }

  function renderTeamBar(teams, activeTeam) {
    const enemy = activeTeam.enemy || { level: 95, res: 0, broken: false };
    const isDoubleDps = activeTeam.teamMode === 'double_dps';

    teamBarEl.innerHTML = `
      <div class="planner-bar-row">
        <div class="planner-team-tabs" role="tablist" aria-label="Times salvos">
          ${teams
            .map(
              (t) => `
                <button class="team-pill ${String(t.id) === String(activeTeam.id) ? 'is-active' : ''}" data-select-team="${escapeHtml(t.id)}" type="button">
                  <span>${escapeHtml(t.name)}</span>
                </button>
              `
            )
            .join('')}
          <button class="team-pill team-pill-add" id="btn-planner-new-team" type="button">+ Novo time</button>
          <button class="team-pill" id="btn-load-mydei-preset" type="button" title="Abrir e restaurar os 4 personagens do seu time real de Mydei (sem duplicar abas)">⚡ Meu Time Mydei</button>
        </div>

        <div class="planner-team-actions">
          <input type="text" class="team-name-input" id="input-team-name" value="${escapeHtml(activeTeam.name)}" aria-label="Nome do time" />
          <button class="btn-chip ${isDoubleDps ? 'is-active' : ''}" id="btn-toggle-team-mode" type="button" title="Alterna o modo de equipe. Efeitos de alvo único usam o Carry selecionado.">
            ${isDoubleDps ? 'Modo: Double DPS' : 'Modo: Carry Único'}
          </button>
          <button class="btn-chip" id="btn-planner-clear-team" type="button">Limpar</button>
          <button class="btn-chip btn-danger-soft" id="btn-planner-delete-team" type="button">Excluir</button>
        </div>
      </div>

      <div class="planner-bar-row planner-enemy-row">
        <div class="enemy-controls">
          <span class="enemy-label">Inimigo Alvo</span>
          <select class="p-mini-select" id="select-enemy-level" aria-label="Nível do inimigo">
            <option value="80" ${enemy.level === 80 ? 'selected' : ''}>Nv. 80</option>
            <option value="90" ${enemy.level === 90 ? 'selected' : ''}>Nv. 90</option>
            <option value="95" ${enemy.level === 95 ? 'selected' : ''}>Nv. 95 (MoC 12)</option>
            <option value="98" ${enemy.level === 98 ? 'selected' : ''}>Nv. 98 (Endgame)</option>
          </select>

          <select class="p-mini-select" id="select-enemy-res" aria-label="Resistência elemental do inimigo">
            <option value="0" ${enemy.res === 0 ? 'selected' : ''}>Fraco (0% RES)</option>
            <option value="20" ${enemy.res === 20 ? 'selected' : ''}>Neutro (20% RES)</option>
            <option value="40" ${enemy.res === 40 ? 'selected' : ''}>Resistente (40% RES)</option>
          </select>

          <button class="btn-chip ${enemy.broken ? 'is-active' : ''}" id="btn-toggle-enemy-broken" type="button">
            ${enemy.broken ? '✓ Fraqueza Quebrada (1,0×)' : 'Tenacidade Intacta (0,9×)'}
          </button>
        </div>

        <div class="baseline-controls">
          <button class="btn-chip ${pinnedBaseline ? 'is-active' : ''}" id="btn-pin-baseline" type="button" ${lastEvalResult?.blocked ? 'disabled':''}>
            ${pinnedBaseline ? '↻ Atualizar Referência' : '📌 Fixar Referência (Antes/Depois)'}
          </button>
          ${pinnedBaseline ? '<button class="btn-link" id="btn-clear-baseline" type="button">Limpar</button>' : ''}
        </div>
      </div>
    `;
  }

  function renderConflicts(conflicts, buildWarnings, speedNotes) {
    const items = [];
    conflicts.forEach((c) => {
      items.push(`
        <div class="conflict-alert">
          <span class="conflict-icon" aria-hidden="true">⚠</span>
          <div>
            <strong>${escapeHtml(c.label)}</strong>
            <p>${escapeHtml(c.message)}</p>
          </div>
        </div>
      `);
    });
    buildWarnings.forEach((w) => {
      items.push(`
        <div class="conflict-alert">
          <span class="conflict-icon" aria-hidden="true">⚠</span>
          <div>
            <strong>Aviso de Build • ${escapeHtml(w.charName)}</strong>
            <p>${escapeHtml(w.message)}</p>
          </div>
        </div>
      `);
    });
    speedNotes.forEach((note) => {
      const isGood = note.includes('ideal');
      items.push(`
        <div class="conflict-alert ${isGood ? 'alert-ok' : ''}">
          <span class="conflict-icon" aria-hidden="true">${isGood ? '✓' : '⏱'}</span>
          <div>
            <strong>Diagnóstico de Velocidade</strong>
            <p>${escapeHtml(note)}</p>
          </div>
        </div>
      `);
    });

    if (!items.length) {
      conflictsEl.hidden = true;
      conflictsEl.innerHTML = '';
    } else {
      conflictsEl.hidden = false;
      conflictsEl.innerHTML = items.join('');
    }
  }

  function renderCardStatRow(s, m) {
    const buildVal = s.slot.sheetMode==='calculated' ? s.input[m.key] : s.build[m.key];
    const combatVal = s.combat[m.key];
    const diff = Number((combatVal - buildVal).toFixed(1));
    const hasGain = diff > 0.05;
    const isZeroed = m.key === 'def' && combatVal === 0 && buildVal > 0;
    const isNaturalCap = m.key === 'critRate' && s.critCappedNatural;
    const isOvercap =
      m.key === 'critRate' &&
      !isNaturalCap &&
      (s.naturalCap ? combatVal > 105.5 : combatVal > 100.5);
    const srcCount = (s.statSources?.[m.key] || []).length;

    const valueClass = isOvercap
      ? 'is-overcap'
      : isNaturalCap
        ? 'is-capped'
        : isZeroed
          ? 'is-zeroed'
          : hasGain
            ? 'has-gain'
            : '';

    const displayCombat = `${Number(Number(combatVal).toFixed(2))}${m.suffix}`;

    return `
      <div
        class="p-stat-row p-stat-row-interactive ${hasGain ? 'is-buffed' : ''}"
        data-hover-slot="${s.index}"
        data-hover-stat="${m.key}"
      >
        <div class="p-stat-label-wrap">
          <img class="p-stat-icon" src="${getAssetUrl(m.icon)}" data-fallback="${getAssetUrl(m.icon, true)}" alt="" loading="lazy" />
          <span class="p-stat-label">${escapeHtml(m.label)}</span>
          ${srcCount ? `<span class="stat-src-count" title="${srcCount} fonte(s) em combate">${srcCount}</span>` : ''}
        </div>
        <div class="p-stat-values">
          <input
            type="number"
            class="p-stat-input"
            data-slot="${s.index}"
            data-stat="${m.key}"
            value="${Number(Number(buildVal).toFixed(4))}"
            step="${m.step}"
            aria-label="${m.label} na ficha"
          />
          <span class="p-stat-arrow">→</span>
          <strong class="p-stat-combat ${valueClass}">
            ${isOvercap ? '⚠ ' : ''}${displayCombat}
          </strong>
        </div>
      </div>
    `;
  }

  function coveragePanel(s, slots) {
    const {slot, char} = s;
    const selector = (title,key,values) => `
      <label>${title}<select class="p-mini-select" data-scenario="${key}" data-index="${s.index}">
        ${values.map(([id,label]) => `<option value="${id}" ${String(slot[key] ?? '') === String(id) ? 'selected':''}>${escapeHtml(label)}</option>`).join('')}
      </select></label>`;
    const toggle = (title,key) => `<label>${title}<input type="checkbox" data-scenario="${key}" data-index="${s.index}" ${slot[key] ? 'checked':''}></label>`;
    const controls = [];
    if (s.rule?.variant==='novaflare') controls.push(selector('Kit','variant',[
      ['','Novaflare (padrão adotado)'],['novaflare','Novaflare'],['legacy','Original • parcial']]));
    for(const [key,label,initial,max] of s.fields??[]) {
      if(key==='exProc' && !s.actions?.canProc && !slot.exProc) continue;
      if(key==='deicide' && !s.actions?.canDeicide && !slot.deicide) continue;
      if(key==='dragonStrike' && slot.memoActive && slot.attackType==='skill') {
        controls.push('<small>Com o Dragão em campo, a Perícia usa Garraespectral.</small>');
        continue;
      }
      if(key==='dragonStrike' && !slot.dragonStrike) continue;
      if(typeof initial==='boolean') controls.push(toggle(label,key));
      else controls.push(`<label>${escapeHtml(label)}<input class="p-stat-input" data-scenario="${key}"
        type="number" min="0" max="${max}" data-index="${s.index}" value="${Number(slot[key])}"></label>`);
    }
    if (char.id === ID.mortenaxblade) {
      controls.push(toggle('Campo e Fúria Infinita','field'));
      if(slot.field && s.chargeLimit) controls.push(selector('Carga','charge',
        Array.from({length:s.chargeLimit+1},(_,i)=>[i,String(i)])));
    }
    if (char.id === ID.sam) controls.push(toggle('Combustão Completa','combustion'));
    if (char.id === ID.robinsummeretto) {
      controls.push(`<label>Vibrações<input class="p-stat-input" data-scenario="vibes" data-index="${s.index}"
        type="number" min="0" max="${s.birdOptions?.limit??50}" value="${Number(slot.vibes)}"></label>`);
      const birds=(s.birdOptions?.validBirds??[0]).map(n=>[n,n===3?'3 • Campo ativo / manutenção':String(n)]);
      if(!birds.some(([n])=>n===slot.birds) || slot.field!==(slot.birds===3) || slot.memoActive!==(slot.birds>0)) {
        controls.push(`<button type="button" class="btn-chip" data-reset-birds="${s.index}">Retirar pássaros e desativar Campo</button>`);
      }
      controls.push(selector('Pássaros','birds',birds));
      controls.push('<small>Com Gravi, os próximos pássaros chegam em 6 e 12 Vibrações. O trio permanece até zero.</small>');
      controls.push(selector('Gerou Vibrações','robinTarget',[['','Escolher'],[-1,'Ninguém'],
        ...slots.filter(t=>t.char && t!==s).map(t=>[t.index,t.char.displayName])]));
    }
    controls.push(selector('Ficha','sheetMode',[['equipped','Já equipada'],['calculated','Somar estáticos']]));
    const attacks=(s.actions?.allowed??['general']).map(k=>[k,ATTACKS[k]]);
    if(!attacks.some(([k])=>k===slot.attackType)) attacks.unshift(['','Selecione um ataque válido']);
    controls.push(selector('Ataque','attackType',attacks));
    if(char.path==='Memory' && char.id!==ID.robinsummeretto) controls.push(toggle('Memoespírito em campo','memoActive'));
    if(s.actions?.summonSource) controls.push(`<small>${escapeHtml(s.actions.summonSource)}</small>`);
    else if(slot.hasSummon) controls.push(toggle('Invocação sem fonte • desmarque para corrigir','hasSummon'));
    for (const entry of s.equipment) {
      for (const {key,label,options} of entry.controls??[]) {
        const selected=String(entry.config[key]??'');
        controls.push(`<label>${escapeHtml(label)}
          <select class="p-mini-select" data-gear="${entry.item.id}" data-field="${key}" data-index="${s.index}">
            <option value="">Escolher</option>
            ${Object.entries(options).map(([v,name])=>`<option value="${v}" ${selected===v?'selected':''}>${escapeHtml(name)}</option>`).join('')}
          </select></label>`);
      }
    }
    controls.push(`<small class="muted">${slot.sheetMode==='calculated'
      ? 'Informe a ficha sem bônus estáticos de equipamentos. Inclua a base do cone.'
      : 'Informe a ficha já equipada. Atributos estimados recebem os estáticos uma vez.'}</small>`);
    return `<section class="p-integrity">
      <details>
        <summary><span class="p-state is-${s.state}">${LABELS[s.state]}</span>
          ${s.estimated?'<span class="p-state is-estimated">Build estimada</span>':''}
        </summary>
        ${s.buffSources.length?`<ul>${s.buffSources.map(x=>`<li>${escapeHtml(x)}</li>`).join('')}</ul>`:''}
        ${s.slot.memoActive || s.slot.hasSummon?`<small>Invocação • bônus próprios</small><ul>${Object.entries(s.memoBonuses)
          .filter(([,value])=>value).map(([key,value])=>`<li>${escapeHtml(({atkFlat:'ATQ',critDmg:'Dano CRIT',critRate:'Chance de CRIT',dmgBonus:'Dano',defIgnore:'Ignorar DEF',hpPct:'PV',healing:'Cura',trueDmg:'Dano Verdadeiro'})[key]??key)} +${fmtNum(value)}${key==='atkFlat'?'':'%'}</li>`).join('')}</ul>`:''}
        <ul>${s.coverage.map(x=>`<li><b class="is-${x.state}">${LABELS[x.state]}</b> • ${escapeHtml(x.source)}<br>${escapeHtml(x.reason)}</li>`).join('')}</ul>
      </details>
      ${controls.join('')}
    </section>`;
  }

  function renderBench(evalResult) {
    benchEl.innerHTML = evalResult.slots
      .map((s) => {
        if (!s.char) {
          return `
            <div class="planner-card planner-card-empty">
              <div class="empty-slot-num">SLOT ${s.index + 1}</div>
              ${evalResult.slots.length>4?`<button type="button" data-clear-slot="${s.index}">Remover slot excedente</button>`:''}
              <button class="btn-add-slot" data-open-char-picker="${s.index}" type="button">
                <span class="plus-circle">+</span>
                <strong>Escolher Personagem</strong>
                <span>Adicionar à bancada</span>
              </button>
            </div>
          `;
        }

        const elObj = elementsMap.get(s.char.element);
        const pathObj = pathsMap.get(s.char.path);
        const relic1 = s.slot.relic1Id ? relicsMap.get(String(s.slot.relic1Id)) : null;
        const relic2 = s.slot.relic2Id && s.slot.relic2Id !== s.slot.relic1Id ? relicsMap.get(String(s.slot.relic2Id)) : null;
        const planar = s.slot.planarId ? relicsMap.get(String(s.slot.planarId)) : null;
        const rowsMeta = getStatRowsMeta(s.char.element);

        const is4p = Boolean(relic1 && !relic2);
        const relicLabel = !relic1
          ? 'Escolher Relíquia (4p / 2p)'
          : is4p
            ? `${relic1.name} (4p)`
            : `${relic1.name} (2p)`;

        const isFloatOpen = floatingSlotIdx === s.index;

        return `
          <article class="planner-card ${s.isCarry ? 'is-carry' : ''} ${s.warnings.length ? 'has-warning' : ''}" data-slot-card="${s.index}">
            <div class="p-card-hero">
              <img class="p-card-art" src="${getAssetUrl(s.char.preview || s.char.icon)}" data-fallback="${getAssetUrl(s.char.icon, true)}" alt="${escapeHtml(s.char.displayName)}" />
              <div class="p-card-scrim"></div>

              <div class="p-hero-top">
                <div class="p-hero-icons">
                  ${elObj?.icon ? `<span class="char-icon-badge"><img src="${getAssetUrl(elObj.icon)}" alt="" /></span>` : ''}
                  ${pathObj?.icon ? `<span class="char-icon-badge"><img src="${getAssetUrl(pathObj.icon)}" alt="" /></span>` : ''}
                </div>
                <div class="p-hero-controls">
                  <button class="p-icon-btn ${s.isCarry ? 'is-carry-active' : ''}" data-set-carry="${s.index}" type="button" title="Definir como Carry Alvo">
                    ${s.isCarry ? '★ Carry' : '☆ Alvo'}
                  </button>
                  <button class="p-icon-btn" data-open-char-picker="${s.index}" type="button" title="Trocar personagem">↻</button>
                  <button class="p-icon-btn" data-clear-slot="${s.index}" type="button" title="Remover do slot">&times;</button>
                </div>
              </div>

              <div class="p-hero-bottom">
                <div class="p-name-line">
                  <h3 class="p-char-name">${escapeHtml(s.char.displayName)}</h3>
                  <select class="p-mini-select" data-slot-eidolon="${s.index}" aria-label="Eidolon">
                    ${[0, 1, 2, 3, 4, 5, 6]
                      .map((e) => `<option value="${e}" ${Number(s.slot.eidolon) === e ? 'selected' : ''}>E${e}</option>`)
                      .join('')}
                  </select>
                  ${EX_MATERIAL[s.char.id]?`<label class="p-mini-select">EX <input type="checkbox" data-scenario="exEidolon" data-index="${s.index}" ${s.slot.exEidolon?'checked':''}></label>`:''}
                </div>
                ${
                  s.rule?.role
                    ? `<span class="p-role-sub">${escapeHtml(s.rule.role)} • ${(s.rule.scaling || []).join(' / ')}</span>`
                    : ''
                }
              </div>
            </div>
            ${coveragePanel(s,evalResult.slots)}
            <div class="p-equip-section">
              <div class="p-equip-row">
                <button class="p-equip-btn" data-open-cone-picker="${s.index}" type="button">
                  ${s.cone ? `<img src="${getAssetUrl(s.cone.icon)}" data-fallback="${getAssetUrl(s.cone.icon, true)}" alt="" />` : '<span class="p-equip-placeholder">LC</span>'}
                  <span class="p-equip-text">${escapeHtml(s.cone ? s.cone.name : 'Escolher Cone de Luz')}</span>
                </button>
                ${
                  s.cone
                    ? `
                      <select class="p-mini-select" data-slot-superimpose="${s.index}" aria-label="Sobreposição">
                        ${[1, 2, 3, 4, 5]
                          .map((r) => `<option value="${r}" ${Number(s.slot.superimpose) === r ? 'selected' : ''}>S${r}</option>`)
                          .join('')}
                      </select>
                    `
                    : ''
                }
              </div>

              <div class="p-relic-pair">
                <button
                  class="p-equip-btn p-equip-compact"
                  data-open-relic-picker="${s.index}"
                  data-relic-field="relic1Id"
                  ${relic1 ? `data-hover-set="${relic1.id}"` : ''}
                  type="button"
                >
                  ${relic1 ? `<img src="${getAssetUrl(relic1.icon)}" data-fallback="${getAssetUrl(relic1.icon, true)}" alt="" />` : '<span class="p-equip-placeholder">4p</span>'}
                  <span class="p-equip-text">${escapeHtml(relicLabel)}</span>
                </button>
                ${
                  relic1
                    ? `
                      <button
                        class="p-equip-btn p-equip-2p"
                        data-open-relic-picker="${s.index}"
                        data-relic-field="relic2Id"
                        ${relic2 ? `data-hover-set="${relic2.id}"` : ''}
                        type="button"
                        title="Adicionar segunda relíquia (2p+2p)"
                      >
                        ${relic2 ? `<img src="${getAssetUrl(relic2.icon)}" alt="" /><span>2p</span>` : '<span>+2p</span>'}
                      </button>
                    `
                    : ''
                }
              </div>

              <div class="p-relic-pair">
                <button
                  class="p-equip-btn p-equip-compact"
                  data-open-relic-picker="${s.index}"
                  data-relic-field="planarId"
                  ${planar ? `data-hover-set="${planar.id}"` : ''}
                  type="button"
                >
                  ${planar ? `<img src="${getAssetUrl(planar.icon)}" data-fallback="${getAssetUrl(planar.icon, true)}" alt="" />` : '<span class="p-equip-placeholder">2p</span>'}
                  <span class="p-equip-text">${escapeHtml(planar ? `${planar.name} (2p)` : 'Escolher Ornamento (2p)')}</span>
                </button>
              </div>
            </div>

            <div class="p-stats-box">
              <div class="p-stats-head">
                <span>Atributo (passe p/ origem)</span>
                <span>${s.slot.sheetMode==='calculated'?'Sem estáticos':'Ficha equipada'} → Prévia</span>
              </div>
              ${rowsMeta.map((m) => renderCardStatRow(s, m)).join('')}
            </div>

            <div class="p-card-footer">
              <div class="p-av-strip">
                <span>AV: <strong>${s.av ?? '—'}</strong></span>
                <span>Ciclo 0: <strong>${s.actionsCycle0 ?? '—'}×</strong></span>
                <span>2 Ciclos: <strong>${s.actionsCycle1 ?? '—'}×</strong></span>
              </div>
              <button class="p-open-float-btn ${isFloatOpen ? 'is-open' : ''}" data-open-float-stats="${s.index}" type="button">
                <span>Buffs &amp; Debuffs</span>
                <span class="p-src-badge">${s.buffSources.length}</span>
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    bindImageFallbacks(benchEl);
  }

  function renderInteractions(evalResult) {
    const blocks = [];

    if (evalResult.cyreneOdes.length) {
      blocks.push(`
        <div class="ode-bench-panel">
          <div class="ode-bench-head">
            <span class="ode-stage-eyebrow">✦ Vínculo Ativo • Esta Ode, a Todas as Vidas (Cyrene)</span>
            <span class="ode-stage-count">${evalResult.cyreneOdes.length} ${evalResult.cyreneOdes.length === 1 ? 'destinatário' : 'destinatários'} na bancada</span>
          </div>
          <div class="ode-bench-grid">
            ${evalResult.cyreneOdes
              .map(
                (ode) => `
                  <div class="ode-bench-card">
                    <img src="${getAssetUrl(ode.char.icon)}" data-fallback="${getAssetUrl(ode.char.icon, true)}" alt="${escapeHtml(ode.char.displayName)}" />
                    <div>
                      <span class="ode-scroll-char">${escapeHtml(ode.char.displayName)}</span>
                      <strong class="ode-bench-title">${escapeHtml(ode.title)}</strong>
                      <p class="ode-bench-text">${highlightGameText(ode.effect, ode.char.id)}</p>
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>
      `);
    }

    for(const [level,label] of Object.entries(GROUPS)) {
      const items=evalResult.synergies.filter(item=>item.level===level);
      if(!items.length) continue;
      const opened=interactionsEl.querySelector('[data-notice-group="'+level+'"]')?.open ?? (level==='conflict');
      blocks.push(`
        <details class="p-notices" data-notice-group="${level}" ${opened?'open':''}>
          <summary>${escapeHtml(label)} · ${items.length}</summary>
          <div class="synergy-grid">
            ${items.map(item=>`
              <article class="synergy-card glass-panel" data-notice="${escapeHtml(item.code)}">
                <h4>${escapeHtml(item.title)}</h4>
                <p>${escapeHtml(item.text)}</p>
              </article>`).join('')}
          </div>
        </details>`);
    }

    if (!blocks.length) {
      interactionsEl.hidden = true;
      interactionsEl.innerHTML = '';
    } else {
      interactionsEl.hidden = false;
      interactionsEl.innerHTML = blocks.join('');
      bindImageFallbacks(interactionsEl);
    }
  }

  function renderSummary(evalResult) {
    if (evalResult.blocked && evalResult.coverage.length) {
      const reasons = evalResult.coverage.filter(x=>['partial','invalid'].includes(x.state));
      summaryEl.hidden = false;
      summaryEl.innerHTML = `<div class="glass-panel summary-panel p-blocked" role="status">
        <strong>${LABELS[evalResult.state]} • Índice e comparação suspensos</strong>
        <p>Os atributos são uma prévia. Confira as condições em cada cartão.</p>
        <ul>${reasons.map(x=>`<li>${escapeHtml(x.source)} • ${escapeHtml(x.reason)}</li>`).join('')}</ul>
      </div>`;
      return;
    }
    if (!evalResult.carry) {
      summaryEl.hidden = true;
      summaryEl.innerHTML = '';
      return;
    }

    summaryEl.hidden = false;
    const c = evalResult.carry;
    const L = c.layers;
    const soloL = c.soloLayers;
    const elCls = ELEMENT_CLASS_MAP[c.char.element] || 'hsr-total';
    const teamGainPct = soloL.effectiveIndex > 0 ? (L.effectiveIndex / soloL.effectiveIndex - 1) * 100 : 0;

    let compareHtml = '';
    if (pinnedBaseline?.key === evalResult.comparisonKey) {
      const relGain =
        pinnedBaseline.effectiveIndex > 0
          ? (L.effectiveIndex / pinnedBaseline.effectiveIndex - 1) * 100
          : 0;
      const sign = relGain >= 0 ? '+' : '';
      const gainClass = relGain > 0.05 ? 'is-pos' : relGain < -0.05 ? 'is-neg' : '';
      const defDiff = Number((L.totalDefPen - pinnedBaseline.totalDefPen).toFixed(1));
      const resDiff = Number((L.totalResPen - pinnedBaseline.totalResPen).toFixed(1));

      compareHtml = `
        <div class="compare-banner">
          <div class="compare-main">
            <span class="compare-label">Antes vs. Depois (vs. ${escapeHtml(pinnedBaseline.label)})</span>
            <strong class="compare-pct ${gainClass}">${sign}${relGain.toFixed(1)}%</strong>
          </div>
          <div class="compare-deltas">
            <span>Índice: ${fmtNum(pinnedBaseline.effectiveIndex)} → <strong>${fmtNum(L.effectiveIndex)}</strong></span>
            <span>DEF: ${defDiff >= 0 ? '+' : ''}${defDiff} p.p.</span>
            <span>RES: ${resDiff >= 0 ? '+' : ''}${resDiff} p.p.</span>
          </div>
        </div>
      `;
    }

    summaryEl.innerHTML = `
      <div class="summary-grid">
        <div class="summary-panel glass-panel">
          <div class="summary-head">
            <div>
              <span class="filter-group-label" style="margin:0;">Camadas Multiplicativas • ${escapeHtml(c.char.displayName)}</span>
              <span class="summary-sub">Inimigo Nv. ${evalResult.enemy.level} • ${evalResult.enemy.res}% RES • ${evalResult.enemy.broken ? 'Quebrado' : 'Intacto'}</span>
            </div>
            <div class="index-badge" data-metric="${c.metric.kind}">
              <span>${c.metric.kind==='normalized_100'?c.metric.label:'Estimativa de golpe'}</span>
              <strong class="hsr-numero ${elCls}">${fmtNum(L.effectiveIndex)}</strong>
              <small>${soloL.effectiveIndex==null?'Sem referência solo':(teamGainPct>0?'+':'')+teamGainPct.toFixed(0)+'% vs. solo'}</small>
            </div>
          </div>

          ${c.metric.kind==='action_estimate'?`<p class="summary-sub">${escapeHtml(c.metric.label)} • ${c.metric.coefficients.map(k=>fmtNum(k*100)+'%').join(' + ')} • referência solo da mesma ação</p>`:''}
          ${L.parts?`<p class="summary-sub">Castorice ${fmtNum(L.parts[0].effectiveIndex)} • Dragão ${fmtNum(L.parts[1].effectiveIndex)} (${fmtNum(L.parts[1].critDmg)}% Dano CRIT, ${fmtNum(L.parts[1].totalDefPen)}% DEF ignorada ou reduzida). Camadas abaixo de Castorice.</p>`:''}
          ${compareHtml}

          <div class="layers-grid layers-grid-4">
            <div class="layer-pill">
              <span>${escapeHtml(L.primaryStat.label)} Combate</span>
              <strong class="hsr-numero hsr-total">${fmtNum(L.baseStatValue)}</strong>
            </div>
            <div class="layer-pill">
              <span>Fator CRIT</span>
              <strong class="hsr-numero hsr-imaginario-destaque">${L.critMult.toFixed(2)}×</strong>
              <small>${L.effCritRate}% / ${fmtNum(L.critDmg)}%${c.combat.critReceived ? ` + ${fmtNum(c.combat.critReceived)}% recebido` : ''}</small>
            </div>
            <div class="layer-pill">
              <span>Bônus de Dano</span>
              <strong class="hsr-numero ${elCls}">+${fmtNum(c.combat.dmgBonus+c.attack.dmgBonus)}%</strong>
              <small>${L.dmgMult.toFixed(2)}×</small>
            </div>
            <div class="layer-pill">
              <span>Red. DEF / Ignorar</span>
              <strong class="hsr-numero hsr-raio-destaque">${L.defShredEff}% / ${L.defIgnoreEff}%</strong>
              <small>Mult. ${L.defMult.toFixed(2)}×</small>
            </div>
            <div class="layer-pill">
              <span>PEN RES / Red. RES</span>
              <strong class="hsr-numero hsr-vento-destaque">${L.resPenEff}% / ${L.resShredEff}%</strong>
              <small>Mult. ${L.resMult.toFixed(2)}×</small>
            </div>
            <div class="layer-pill">
              <span>Vulnerabilidade</span>
              <strong class="hsr-numero hsr-fogo-destaque">+${L.vulnEff}%</strong>
              <small>${L.vulnMult.toFixed(2)}×</small>
            </div>
            <div class="layer-pill">
              <span>Dano Verdadeiro</span>
              <strong class="hsr-numero hsr-verdadeiro">+${L.trueDmgEff}%</strong>
              <small>${L.trueDmgMult.toFixed(2)}×</small>
            </div>
            <div class="layer-pill">
              <span>Multiplicador independente × coeficiente</span>
              <strong class="hsr-numero hsr-total">${fmtNum(L.independent)} × ${fmtNum(L.coefficient)}</strong>
            </div>
            <div class="layer-pill">
              <span>Tenacidade</span>
              <strong class="hsr-numero hsr-total">${L.toughnessMult.toFixed(1)}×</strong>
              <small>${evalResult.enemy.broken ? 'Quebrado' : 'Intacto'}</small>
            </div>
          </div>
        </div>

        <div class="summary-panel glass-panel">
          <div class="summary-head">
            <span class="filter-group-label" style="margin:0;">Ordem de Ação • Ciclo 0 (150 AV)</span>
            <span class="toolbar-counter">${evalResult.timeline.length} ações</span>
          </div>
          <div class="av-timeline">
            ${
              evalResult.timeline.length
                ? evalResult.timeline
                    .map(
                      (ev) => `
                        <div class="av-chip ${ev.slotIndex === c.index ? 'is-carry' : ''}">
                          <img src="${getAssetUrl(ev.char.icon)}" data-fallback="${getAssetUrl(ev.char.icon, true)}" alt="" />
                          <div>
                            <strong>${escapeHtml(ev.char.displayName.split(' ')[0])}</strong>
                            <span>T${ev.turn} • ${ev.av} AV</span>
                          </div>
                        </div>
                      `
                    )
                    .join('')
                : '<p class="muted" style="margin:0;">Adicione personagens para simular a ordem de turnos.</p>'
            }
          </div>
        </div>
      </div>
    `;
    bindImageFallbacks(summaryEl);
  }

  function blockPlanner(reason) {
    loaded = false;
    lastEvalResult = null;
    pinnedBaseline = null;
    for (const el of [summaryEl,conflictsEl,teamBarEl,benchEl,interactionsEl]) el.replaceChildren();
    closeFloatingWindow();
    setStatus('Inválido • Cálculo bloqueado. ' + reason, true);
  }

  function render() {
    if (!loaded) return;
    const teams = ensureTeams();
    const activeTeam = getActiveTeam();
    // Um slot antigo sem a flag herda a posse. Uma escolha explícita, inclusive false, prevalece.
    const owned=getAccount()?.characters;
    const slots=activeTeam.slots.map(slot=>EX_MATERIAL[slot.charId] && slot.exEidolon===undefined
      ? {...slot,exEidolon:owned?.[slot.charId]?.exEidolon??false}:slot);
    lastEvalResult = evaluateTeam({ team:{...activeTeam,slots}, catalog });
    if (!lastEvalResult.integrity.valid) return blockPlanner(lastEvalResult.integrity.errors.join(' • '));
    if (lastEvalResult.blocked || pinnedBaseline?.key !== lastEvalResult.comparisonKey) pinnedBaseline = null;
    renderTeamBar(teams, activeTeam);

    renderConflicts(lastEvalResult.conflicts, lastEvalResult.buildWarnings, lastEvalResult.speedNotes);
    renderBench(lastEvalResult);
    renderInteractions(lastEvalResult);
    renderSummary(lastEvalResult);
    renderFloatingStatsWindow(lastEvalResult);
  }

  teamBarEl?.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-select-team]');
    if (tab) {
      activeTeamId = String(tab.dataset.selectTeam);
      floatingSlotIdx = null;
      render();
      return;
    }

    if (e.target.closest('#btn-planner-new-team')) {
      const teams = ensureTeams();
      const next = createDefaultTeam(`Time ${teams.length + 1}`);
      teams.push(next);
      activeTeamId = next.id;
      floatingSlotIdx = null;
      saveAndRender();
      return;
    }

    if (e.target.closest('#btn-load-mydei-preset')) {
      const teams = ensureTeams();
      const preset = createMydeiRealTeam();
      const existing = teams.find(
        (t) => String(t.id || '').startsWith('team_mydei_real_') || t.name === 'Mydei • Conta Real'
      );
      if (existing) {
        existing.name = preset.name;
        existing.carrySlot = preset.carrySlot;
        existing.teamMode = preset.teamMode;
        existing.enemy = { ...preset.enemy };
        existing.slots = preset.slots;
        activeTeamId = existing.id;
      } else {
        teams.push(preset);
        activeTeamId = preset.id;
      }
      floatingSlotIdx = null;
      saveAndRender();
      return;
    }

    if (e.target.closest('#btn-toggle-team-mode')) {
      const team = getActiveTeam();
      team.teamMode = team.teamMode === 'double_dps' ? 'hypercarry' : 'double_dps';
      saveAndRender();
      return;
    }

    if (e.target.closest('#btn-planner-clear-team')) {
      const team = getActiveTeam();
      team.slots = [createEmptySlot(), createEmptySlot(), createEmptySlot(), createEmptySlot()];
      team.carrySlot = 0;
      floatingSlotIdx = null;
      saveAndRender();
      return;
    }

    if (e.target.closest('#btn-planner-delete-team')) {
      const account = getAccount();
      const teams = ensureTeams();
      const currentIdx = teams.findIndex((t) => String(t.id) === String(activeTeamId));

      if (teams.length <= 1) {
        const fresh = createDefaultTeam('Time 1');
        account.teams = [fresh];
        activeTeamId = fresh.id;
      } else {
        const removeIdx = currentIdx >= 0 ? currentIdx : 0;
        teams.splice(removeIdx, 1);
        const nextIdx = Math.min(removeIdx, teams.length - 1);
        activeTeamId = teams[nextIdx].id;
      }
      floatingSlotIdx = null;
      saveAndRender();
      return;
    }

    if (e.target.closest('#btn-toggle-enemy-broken')) {
      const team = getActiveTeam();
      team.enemy.broken = !team.enemy.broken;
      saveAndRender();
      return;
    }

    if (e.target.closest('#btn-pin-baseline')) {
      if (lastEvalResult?.carry && !lastEvalResult.blocked) {
        const c = lastEvalResult.carry;
        pinnedBaseline = {
          key: lastEvalResult.comparisonKey,
          label: `${c.char.displayName} E${c.slot.eidolon}`,
          effectiveIndex: c.layers.effectiveIndex,
          totalDefPen: c.layers.totalDefPen,
          totalResPen: c.layers.totalResPen
        };
        render();
      }
      return;
    }

    if (e.target.closest('#btn-clear-baseline')) {
      pinnedBaseline = null;
      render();
    }
  });

  teamBarEl?.addEventListener('change', (e) => {
    const team = getActiveTeam();
    if (e.target.id === 'input-team-name') {
      team.name = e.target.value.trim() || 'Time sem nome';
      saveAndRender();
      return;
    }
    if (e.target.id === 'select-enemy-level') {
      team.enemy.level = Number(e.target.value) || 95;
      saveAndRender();
      return;
    }
    if (e.target.id === 'select-enemy-res') {
      team.enemy.res = Number(e.target.value) || 0;
      saveAndRender();
    }
  });

  benchEl?.addEventListener('click', (e) => {
    const charBtn = e.target.closest('[data-open-char-picker]');
    if (charBtn) {
      openCharPicker(Number(charBtn.dataset.openCharPicker));
      return;
    }
    const coneBtn = e.target.closest('[data-open-cone-picker]');
    if (coneBtn) {
      openConePicker(Number(coneBtn.dataset.openConePicker));
      return;
    }
    const relicBtn = e.target.closest('[data-open-relic-picker]');
    if (relicBtn) {
      openRelicPicker(Number(relicBtn.dataset.openRelicPicker), relicBtn.dataset.relicField);
      return;
    }
    const floatBtn = e.target.closest('[data-open-float-stats]');
    if (floatBtn) {
      const idx = Number(floatBtn.dataset.openFloatStats);
      floatingSlotIdx = floatingSlotIdx === idx ? null : idx;
      if (lastEvalResult) {
        renderFloatingStatsWindow(lastEvalResult);
        renderBench(lastEvalResult);
      }
      return;
    }
    const carryBtn = e.target.closest('[data-set-carry]');
    if (carryBtn) {
      const team = getActiveTeam();
      team.carrySlot = Number(carryBtn.dataset.setCarry);
      saveAndRender();
      return;
    }
    const resetBirds=e.target.closest('[data-reset-birds]');
    if(resetBirds) {
      const slot=getActiveTeam().slots[Number(resetBirds.dataset.resetBirds)];
      Object.assign(slot,{birds:0,field:false,memoActive:false});
      saveAndRender();
      return;
    }
    const clearBtn = e.target.closest('[data-clear-slot]');
    if (clearBtn) {
      const idx = Number(clearBtn.dataset.clearSlot);
      const team = getActiveTeam();
      if(team.slots.length>4) {
        team.slots.splice(idx,1);
        if(team.carrySlot>idx) team.carrySlot--;
        else if(team.carrySlot===idx) team.carrySlot=0;
      } else team.slots[idx] = createEmptySlot();
      if (floatingSlotIdx === idx) floatingSlotIdx = null;
      saveAndRender();
      return;
    }

    const statRow = e.target.closest('.p-stat-row-interactive');
    if (statRow && !e.target.closest('.p-stat-input')) {
      showStatTooltip(Number(statRow.dataset.hoverSlot), statRow.dataset.hoverStat, e.clientX, e.clientY);
    }
  });

  benchEl?.addEventListener('mouseover', (e) => {
    const row = e.target.closest('[data-hover-stat]');
    if (row) {
      showStatTooltip(Number(row.dataset.hoverSlot), row.dataset.hoverStat, e.clientX, e.clientY);
      return;
    }
    const setBtn = e.target.closest('[data-hover-set]');
    if (setBtn) {
      showSetTooltip(setBtn.dataset.hoverSet, e.clientX, e.clientY);
    }
  });

  benchEl?.addEventListener('mousemove', (e) => {
    if (!hoverTipEl?.hidden) positionTooltip(e.clientX, e.clientY);
  });

  benchEl?.addEventListener('mouseout', (e) => {
    if (e.target.closest('[data-hover-stat]') || e.target.closest('[data-hover-set]')) {
      hideHoverTooltip();
    }
  });

  benchEl?.addEventListener('change', (e) => {
    const team = getActiveTeam();
    if (e.target.matches('[data-gear]')) {
      const {gear,field,index}=e.target.dataset;
      const slot=team.slots[Number(index)];
      slot.gear={...slot.gear,[gear]:{...slot.gear?.[gear],[field]:e.target.value}};
      if (gear===ID.moon) slot.moonBranch=e.target.value;
      saveAndRender();
      return;
    }
    if (e.target.matches('[data-scenario]')) {
      const {scenario, index} = e.target.dataset;
      const slot = team.slots[Number(index)];
      const input = e.target;
      if (input.type === 'checkbox') slot[scenario] = input.checked;
      else if (scenario==='variant') slot.variant=input.value||undefined;
      else if (['sheetMode','attackType'].includes(scenario)) slot[scenario] = input.value;
      else slot[scenario] = input.value === '' ? null : Number(input.value);
      if (scenario==='robinTarget') slot.robinTargetId=team.slots[slot.robinTarget]?.charId;
      if (scenario==='exEidolon' && !input.checked) slot.exProc=false;
      if(scenario==='memoActive' && !slot.memoActive) slot.dragonStrike=false;
      if(scenario==='aboveOneHp' && !slot.aboveOneHp && ['skill','follow'].includes(slot.attackType)) slot.attackType='general';
      if(scenario==='attackType') {
        if(slot.attackType!=='ult') slot.exProc=false;
        if(slot.attackType!=='skill') {slot.dragonStrike=false;slot.deicide=false;}
      }
      if(scenario==='field' && !slot.field && ['skill','follow','ult'].includes(slot.attackType)) slot.attackType='general';
      if(scenario==='charge' && slot.attackType==='follow' && slot.charge!==lastEvalResult.slots[index].chargeLimit) slot.attackType='general';
      if(String(slot.charId)===ID.robinsummeretto && ['birds','vibes'].includes(scenario)) {
        const [,,,,,second,third]=lastEvalResult.slots[index].kit.bySkill['151204'].row;
        if(!slot.vibes) slot.birds=0;
        else if(slot.birds && slot.birds!==3) slot.birds=slot.vibes>=third?3:slot.vibes>=second?2:1;
        slot.field=slot.birds===3;
        slot.memoActive=slot.birds>0;
      }
      saveAndRender();
      return;
    }
    if (e.target.matches('[data-slot-eidolon]')) {
      const target=team.slots[Number(e.target.dataset.slotEidolon)];
      target.eidolon=Number(e.target.value)||0;
      if(String(target.charId)===ID.mortenaxblade) delete target.charge;
      saveAndRender();
      return;
    }
    if (e.target.matches('[data-slot-superimpose]')) {
      team.slots[Number(e.target.dataset.slotSuperimpose)].superimpose = Number(e.target.value) || 1;
      saveAndRender();
      return;
    }
    if (e.target.matches('.p-stat-input')) {
      const idx = Number(e.target.dataset.slot);
      const statKey = e.target.dataset.stat;
      const raw = e.target.value.trim();
      if (!team.slots[idx].stats) team.slots[idx].stats = {};
      team.slots[idx].stats[statKey] = raw === '' ? null : Number(raw);
      saveAndRender();
    }
  });

  floatWinEl?.addEventListener('click', (e) => {
    if (e.target.closest('#btn-close-float-stats')) {
      closeFloatingWindow();
      return;
    }
    const slotBtn = e.target.closest('[data-float-slot]');
    if (slotBtn) {
      floatingSlotIdx = Number(slotBtn.dataset.floatSlot);
      if (lastEvalResult) {
        renderFloatingStatsWindow(lastEvalResult);
        renderBench(lastEvalResult);
      }
    }
  });

  document.addEventListener('click', (e) => {
    if (floatingSlotIdx === null) return;
    if (e.target.closest('#planner-stats-float')) return;
    if (e.target.closest('[data-open-float-stats]')) return;
    closeFloatingWindow();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      hideHoverTooltip();
      closeFloatingWindow();
    }
  });

  async function load({ forceRefresh = false } = {}) {
    if (loaded && !forceRefresh) {
      render();
      return;
    }
    if (loadPromise && !forceRefresh) return loadPromise;

    loadPromise = (async () => {
      setStatus('Preparando Bancada de Times e carregando catálogos...');
      try {
        catalog = await loadCatalog();
        signatureCones = catalog.signatures;
        charRules = catalog.rules.characters;
        coneRules = catalog.rules.cones;
        relicRules = catalog.rules.sets;
        const rosterCompact = catalog;
        const conesCompact = catalog;
        const relicsCompact = catalog.sets;

        elementsMap = new Map((rosterCompact?.elements || []).map((e) => [e.id, e]));
        pathsMap = new Map((rosterCompact?.paths || []).map((p) => [p.id, p]));

        charsList = (rosterCompact?.characters || [])
          .filter((c) => !isMaleTrailblazer(c.id))
          .map((c) => {
            const pathName = pathsMap.get(c.path)?.name || c.path || '';
            const elName = elementsMap.get(c.element)?.name || c.element || '';
            const displayName = resolveCharDisplayName(c, pathName);
            return {
              ...c,
              displayName,
              searchable: normalizeText([displayName, c.name, elName, pathName].join(' '))
            };
          });
        charsMap = new Map(charsList.map((c) => [c.id, c]));

        conesList = (conesCompact?.cones || []).map((c) => ({
          ...c,
          searchable: normalizeText([c.name, c.skillName, c.skillDesc].join(' '))
        }));
        conesMap = new Map(conesList.map((c) => [c.id, c]));

        relicsList = (relicsCompact || []).map((s) => ({
          ...s,
          searchable: normalizeText([s.name, ...(s.desc || [])].join(' '))
        }));
        relicsMap = new Map(relicsList.map((s) => [s.id, s]));

        loaded = true;
        setStatus('');
        render();
      } catch (err) {
        blockPlanner(err.message);
      } finally {
        loadPromise = null;
      }
    })();

    return loadPromise;
  }

  return { load, render, isLoaded: () => loaded };
}
