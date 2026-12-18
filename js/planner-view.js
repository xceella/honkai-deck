import {
  bindImageFallbacks,
  getAssetUrl,
  loadLocalJson,
  readCompactCache
} from './data-loader.js';
import { escapeHtml, highlightGameText } from './text-format.js';
import {
  createDefaultTeam,
  createEmptySlot,
  evaluateTeam
} from './planner-engine.js';

const ELEMENT_CLASS_MAP = {
  Physical: 'hsr-fisico-destaque',
  Fire: 'hsr-fogo-destaque',
  Ice: 'hsr-gelo-destaque',
  Thunder: 'hsr-raio-destaque',
  Wind: 'hsr-vento-destaque',
  Quantum: 'hsr-quantico-destaque',
  Imaginary: 'hsr-imaginario-destaque'
};

const ADVANCE_OPTIONS = [
  { id: 'none', label: 'Sem avanço extra' },
  { id: 'vonwacq', label: 'Vonwacq (40% T1)' },
  { id: 'eagle', label: 'Águia 4p (25%)' },
  { id: 'ddd1', label: 'Dança! S1 (16% time)' },
  { id: 'ddd5', label: 'Dança! S5 (24% time)' }
];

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
  return Number(val || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}

export function createPlannerController({
  getAccount,
  persistAccount,
  openDrawer,
  closeDrawer,
  ensureCatalogsLoaded
}) {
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
  let pinnedBaseline = null; // Snapshot para Comparador Antes vs. Depois

  const teamBarEl = document.getElementById('planner-team-bar');
  const conflictsEl = document.getElementById('planner-conflicts');
  const benchEl = document.getElementById('planner-bench');
  const interactionsEl = document.getElementById('planner-interactions');
  const summaryEl = document.getElementById('planner-summary');
  const statusEl = document.getElementById('planner-status');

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
    if (!Array.isArray(account.teams) || !account.teams.length) {
      account.teams = [createDefaultTeam('Time Principal')];
      persistAccount();
    }
    account.teams.forEach((t) => {
      if (!t.enemy) t.enemy = { level: 95, res: 0, broken: false };
    });
    if (!activeTeamId || !account.teams.some((t) => t.id === activeTeamId)) {
      activeTeamId = account.teams[0].id;
    }
    return account.teams;
  }

  function getActiveTeam() {
    const teams = ensureTeams();
    return teams.find((t) => t.id === activeTeamId) || teams[0];
  }

  function saveAndRender() {
    persistAccount();
    render();
  }

  // =========================================================
  // Seletores na Gaveta Lateral (Personagem / Cone / Relíquia)
  // =========================================================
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

      if (!filtered.length) {
        listEl.innerHTML = '<p class="muted" style="padding:12px 0;">Nenhum personagem encontrado.</p>';
        return;
      }

      listEl.innerHTML = filtered
        .map((c) => {
          const elObj = elementsMap.get(c.element);
          const pathObj = pathsMap.get(c.path);
          const owned = ownedChars[c.id];
          const isUsed = usedIds.has(c.id);
          return `
            <button class="picker-item ${isUsed ? 'is-used' : ''}" data-pick-char="${c.id}" type="button" ${isUsed ? 'disabled' : ''}>
              <img class="picker-avatar" src="${getAssetUrl(c.icon)}" data-fallback="${getAssetUrl(c.icon, true)}" alt="" loading="lazy" />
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
        .join('');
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
          const defaultConeId = sigId;
          const defaultS = defaultConeId && ownedCones[defaultConeId]?.owned ? ownedCones[defaultConeId].superimpose : 1;

          team.slots[slotIdx] = {
            ...createEmptySlot(),
            charId,
            eidolon: owned?.owned ? owned.eidolon : 0,
            coneId: defaultConeId,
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
                  PV ${c.stats80.hp} • ATQ ${c.stats80.atk} • DEF ${c.stats80.def}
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
          if (coneId && ownedCones[coneId]?.owned) {
            slot.superimpose = ownedCones[coneId].superimpose;
          } else {
            slot.superimpose = 1;
          }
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
              <img class="picker-avatar" src="${getAssetUrl(s.icon)}" data-fallback="${getAssetUrl(s.icon, true)}" alt="" loading="lazy" />
              <div class="picker-meta">
                <div class="picker-name-row">
                  <strong>${escapeHtml(s.name)}</strong>
                  ${rRule ? '<span class="badge-brain">Motor</span>' : ''}
                  ${rRule?.stackKey ? '<span class="badge-warn-mini">Não acumula</span>' : ''}
                </div>
                <span class="picker-sub">${escapeHtml((s.desc?.[0] || '').slice(0, 90))}${(s.desc?.[0] || '').length > 90 ? '…' : ''}</span>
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

  // =========================================================
  // Renderização da Bancada
  // =========================================================
  function renderTeamBar(teams, activeTeam) {
    const enemy = activeTeam.enemy || { level: 95, res: 0, broken: false };

    teamBarEl.innerHTML = `
      <div class="planner-bar-row">
        <div class="planner-team-tabs" role="tablist" aria-label="Times salvos">
          ${teams
            .map(
              (t) => `
                <button class="team-pill ${t.id === activeTeam.id ? 'is-active' : ''}" data-select-team="${escapeHtml(t.id)}" type="button">
                  <span>${escapeHtml(t.name)}</span>
                </button>
              `
            )
            .join('')}
          <button class="team-pill team-pill-add" id="btn-planner-new-team" type="button" title="Criar novo time">+ Novo time</button>
        </div>

        <div class="planner-team-actions">
          <input type="text" class="team-name-input" id="input-team-name" value="${escapeHtml(activeTeam.name)}" aria-label="Nome do time" />
          <button class="btn-chip" id="btn-planner-clear-team" type="button" title="Limpar os 4 slots">Limpar</button>
          ${teams.length > 1 ? '<button class="btn-chip btn-danger-soft" id="btn-planner-delete-team" type="button" title="Excluir este time">Excluir</button>' : ''}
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
          <button class="btn-chip ${pinnedBaseline ? 'is-active' : ''}" id="btn-pin-baseline" type="button" title="Travar o estado atual do Carry para medir ganho relativo (%) ao trocar build, Cone ou suporte">
            ${pinnedBaseline ? '↻ Atualizar Referência' : '📌 Fixar Referência (Antes/Depois)'}
          </button>
          ${pinnedBaseline ? '<button class="btn-link" id="btn-clear-baseline" type="button">Limpar</button>' : ''}
        </div>
      </div>
    `;
  }

  function renderConflicts(conflicts, speedNotes) {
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

  function renderStatRow(slotIdx, key, label, buildVal, combatVal, suffix = '') {
    const diff = Number((combatVal - buildVal).toFixed(1));
    const hasGain = diff > 0.05;
    const isOvercap = key === 'critRate' && combatVal > 100.5;
    return `
      <div class="p-stat-row">
        <span class="p-stat-label">${label}</span>
        <div class="p-stat-values">
          <input
            type="number"
            class="p-stat-input"
            data-slot="${slotIdx}"
            data-stat="${key}"
            value="${buildVal}"
            step="${key === 'spd' || key === 'critRate' || key === 'critDmg' || key === 'breakEffect' ? '0.1' : '1'}"
            aria-label="${label} na ficha"
          />
          <span class="p-stat-arrow">→</span>
          <strong class="p-stat-combat ${hasGain ? 'has-gain' : ''} ${isOvercap ? 'is-overcap' : ''}">
            ${Math.round(combatVal * 10) / 10}${suffix}
          </strong>
        </div>
      </div>
    `;
  }

  function renderBench(evalResult) {
    benchEl.innerHTML = evalResult.slots
      .map((s) => {
        if (!s.char) {
          return `
            <div class="planner-card planner-card-empty">
              <div class="empty-slot-num">SLOT ${s.index + 1}</div>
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

        const is4p = Boolean(relic1 && !relic2);
        const relicLabel = !relic1
          ? 'Escolher Relíquia (4p / 2p)'
          : is4p
            ? `${relic1.name} (4p)`
            : `${relic1.name} (2p)`;

        return `
          <article class="planner-card ${s.isCarry ? 'is-carry' : ''} ${s.warnings.length ? 'has-warning' : ''}" data-slot-card="${s.index}">
            <!-- Topo com Arte Oficial -->
            <div class="p-card-hero">
              <img class="p-card-art" src="${getAssetUrl(s.char.preview || s.char.icon)}" data-fallback="${getAssetUrl(s.char.icon, true)}" alt="${escapeHtml(s.char.displayName)}" />
              <div class="p-card-scrim"></div>

              <div class="p-hero-top">
                <div class="p-hero-icons">
                  ${elObj?.icon ? `<span class="char-icon-badge"><img src="${getAssetUrl(elObj.icon)}" alt="" /></span>` : ''}
                  ${pathObj?.icon ? `<span class="char-icon-badge"><img src="${getAssetUrl(pathObj.icon)}" alt="" /></span>` : ''}
                </div>
                <div class="p-hero-controls">
                  <button class="p-icon-btn ${s.isCarry ? 'is-carry-active' : ''}" data-set-carry="${s.index}" type="button" title="Definir como Carry Alvo (recebe buffs de alvo único)">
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
                </div>
                ${
                  s.rule?.role
                    ? `<span class="p-role-sub">${escapeHtml(s.rule.role)} • ${(s.rule.scaling || []).join(' / ')}</span>`
                    : ''
                }
              </div>
            </div>

            <!-- Equipamento: Cone + Relíquias + Ornamento + Avanço -->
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
                <button class="p-equip-btn p-equip-compact" data-open-relic-picker="${s.index}" data-relic-field="relic1Id" type="button" title="Relíquia Principal">
                  ${relic1 ? `<img src="${getAssetUrl(relic1.icon)}" data-fallback="${getAssetUrl(relic1.icon, true)}" alt="" />` : '<span class="p-equip-placeholder">4p</span>'}
                  <span class="p-equip-text">${escapeHtml(relicLabel)}</span>
                </button>
                ${
                  relic1
                    ? `
                      <button class="p-equip-btn p-equip-2p" data-open-relic-picker="${s.index}" data-relic-field="relic2Id" type="button" title="Adicionar segunda relíquia (2p+2p)">
                        ${relic2 ? `<img src="${getAssetUrl(relic2.icon)}" alt="" /><span>2p</span>` : '<span>+2p</span>'}
                      </button>
                    `
                    : ''
                }
              </div>

              <div class="p-relic-pair">
                <button class="p-equip-btn p-equip-compact" data-open-relic-picker="${s.index}" data-relic-field="planarId" type="button" title="Ornamento Plano (2p)">
                  ${planar ? `<img src="${getAssetUrl(planar.icon)}" data-fallback="${getAssetUrl(planar.icon, true)}" alt="" />` : '<span class="p-equip-placeholder">2p</span>'}
                  <span class="p-equip-text">${escapeHtml(planar ? `${planar.name} (2p)` : 'Escolher Ornamento (2p)')}</span>
                </button>
              </div>

              <select class="p-advance-select" data-slot-advance="${s.index}" aria-label="Avanço de ação">
                ${ADVANCE_OPTIONS.map(
                  (opt) =>
                    `<option value="${opt.id}" ${(s.slot.advancePreset || 'none') === opt.id ? 'selected' : ''}>⏱ ${escapeHtml(opt.label)}</option>`
                ).join('')}
              </select>
            </div>

            <!-- Alertas inline (conflito / overcap) -->
            ${
              s.warnings.length
                ? `<div class="p-warnings">${s.warnings.map((w) => `<div class="p-warn-pill">⚠ ${escapeHtml(w)}</div>`).join('')}</div>`
                : ''
            }

            <!-- Atributos Vivos (Ficha -> Em Combate) -->
            <div class="p-stats-box">
              <div class="p-stats-head">
                <span>Atributo</span>
                <span>Ficha → Em Combate</span>
              </div>
              ${renderStatRow(s.index, 'hp', 'PV', s.build.hp, s.combat.hp)}
              ${renderStatRow(s.index, 'atk', 'ATQ', s.build.atk, s.combat.atk)}
              ${renderStatRow(s.index, 'def', 'DEF', s.build.def, s.combat.def)}
              ${renderStatRow(s.index, 'spd', 'VEL', s.build.spd, s.combat.spd)}
              ${renderStatRow(s.index, 'critRate', 'Chance de CRIT', s.build.critRate, s.combat.critRate, '%')}
              ${renderStatRow(s.index, 'critDmg', 'Dano CRIT', s.build.critDmg, s.combat.critDmg, '%')}
              ${renderStatRow(s.index, 'breakEffect', 'Efeito de Quebra', s.build.breakEffect, s.combat.breakEffect, '%')}
            </div>

            <!-- Rodapé de AV & Buffs Recebidos -->
            <div class="p-card-footer">
              <div class="p-av-strip">
                <span>AV: <strong>${s.av}</strong></span>
                <span>Ciclo 0: <strong>${s.actionsCycle0}×</strong></span>
                <span>2 Ciclos: <strong>${s.actionsCycle1}×</strong></span>
              </div>
              ${
                s.buffSources.length
                  ? `<details class="p-buff-details">
                      <summary>Fontes em combate (${s.buffSources.length})</summary>
                      <ul>${s.buffSources.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
                    </details>`
                  : ''
              }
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
            <span class="ode-stage-count">${evalResult.cyreneOdes.length} ${evalResult.cyreneOdes.length === 1 ? 'Herdeiro' : 'Herdeiros'} na bancada</span>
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

    if (evalResult.synergies.length) {
      blocks.push(`
        <div class="synergy-grid">
          ${evalResult.synergies
            .map(
              (syn) => `
                <div class="synergy-card glass-panel" style="--syn-color: ${escapeHtml(syn.color)};">
                  <span class="tag-group" style="--grp-color: ${escapeHtml(syn.color)};">${escapeHtml(syn.badge)}</span>
                  <h4>${escapeHtml(syn.title)}</h4>
                  <p>${highlightGameText(syn.text)}</p>
                </div>
              `
            )
            .join('')}
        </div>
      `);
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

    // Ganho do Time sobre Combate Solo
    const teamGainPct =
      soloL.effectiveIndex > 0 ? ((L.effectiveIndex / soloL.effectiveIndex - 1) * 100) : 0;

    // Comparador Antes vs. Depois (se referência fixada)
    let compareHtml = '';
    if (pinnedBaseline) {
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
            <div class="index-badge">
              <span>Índice Efetivo (100% mult.)</span>
              <strong class="hsr-numero ${elCls}">${fmtNum(L.effectiveIndex)}</strong>
              <small>+${teamGainPct.toFixed(0)}% vs. solo</small>
            </div>
          </div>

          ${compareHtml}

          <div class="layers-grid">
            <div class="layer-pill">
              <span>${escapeHtml(L.primaryStat.label)} Combate</span>
              <strong class="hsr-numero hsr-total">${fmtNum(L.baseStatValue)}</strong>
            </div>
            <div class="layer-pill">
              <span>Fator CRIT</span>
              <strong class="hsr-numero hsr-imaginario-destaque">${L.critMult.toFixed(2)}×</strong>
              <small>${L.effCritRate}% / ${c.combat.critDmg}%</small>
            </div>
            <div class="layer-pill">
              <span>Bônus de Dano</span>
              <strong class="hsr-numero ${elCls}">+${c.combat.dmgBonus}%</strong>
              <small>${L.dmgMult.toFixed(2)}×</small>
            </div>
            <div class="layer-pill">
              <span>DEF (Red. / Ign.)</span>
              <strong class="hsr-numero hsr-raio-destaque">${c.combat.defShred}% / ${c.combat.defIgnore}%</strong>
              <small>Mult. ${L.defMult.toFixed(2)}×</small>
            </div>
            <div class="layer-pill">
              <span>RES (PEN / Red.)</span>
              <strong class="hsr-numero hsr-vento-destaque">${c.combat.resPen}% / ${c.combat.resShred}%</strong>
              <small>Mult. ${L.resMult.toFixed(2)}×</small>
            </div>
            <div class="layer-pill">
              <span>Vuln. / D. Verd.</span>
              <strong class="hsr-numero hsr-verdadeiro">+${c.combat.vuln}% / +${c.combat.trueDmg}%</strong>
              <small>${(L.vulnMult * L.trueDmgMult).toFixed(2)}×</small>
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
                            <strong>${escapeHtml(ev.char.displayName.split(' ')[0])}${ev.tag ? ` <em>${escapeHtml(ev.tag)}</em>` : ''}</strong>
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

  let lastEvalResult = null;

  function render() {
    if (!loaded) return;
    const teams = ensureTeams();
    const activeTeam = getActiveTeam();

    renderTeamBar(teams, activeTeam);

    lastEvalResult = evaluateTeam({
      team: activeTeam,
      charsMap,
      conesMap,
      relicsMap,
      charRules,
      coneRules,
      relicRules
    });

    renderConflicts(lastEvalResult.conflicts, lastEvalResult.speedNotes);
    renderBench(lastEvalResult);
    renderInteractions(lastEvalResult);
    renderSummary(lastEvalResult);
  }

  // =========================================================
  // Eventos Delegados
  // =========================================================
  teamBarEl?.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-select-team]');
    if (tab) {
      activeTeamId = tab.dataset.selectTeam;
      render();
      return;
    }

    if (e.target.closest('#btn-planner-new-team')) {
      const teams = ensureTeams();
      const next = createDefaultTeam(`Time ${teams.length + 1}`);
      teams.push(next);
      activeTeamId = next.id;
      saveAndRender();
      return;
    }

    if (e.target.closest('#btn-planner-clear-team')) {
      const team = getActiveTeam();
      team.slots = [createEmptySlot(), createEmptySlot(), createEmptySlot(), createEmptySlot()];
      team.carrySlot = 0;
      saveAndRender();
      return;
    }

    if (e.target.closest('#btn-planner-delete-team')) {
      const account = getAccount();
      if (account.teams.length <= 1) return;
      account.teams = account.teams.filter((t) => t.id !== activeTeamId);
      activeTeamId = account.teams[0].id;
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
      if (lastEvalResult?.carry) {
        const c = lastEvalResult.carry;
        pinnedBaseline = {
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

    const carryBtn = e.target.closest('[data-set-carry]');
    if (carryBtn) {
      const team = getActiveTeam();
      team.carrySlot = Number(carryBtn.dataset.setCarry);
      saveAndRender();
      return;
    }

    const clearBtn = e.target.closest('[data-clear-slot]');
    if (clearBtn) {
      const team = getActiveTeam();
      team.slots[Number(clearBtn.dataset.clearSlot)] = createEmptySlot();
      saveAndRender();
    }
  });

  benchEl?.addEventListener('change', (e) => {
    const team = getActiveTeam();

    if (e.target.matches('[data-slot-eidolon]')) {
      const idx = Number(e.target.dataset.slotEidolon);
      team.slots[idx].eidolon = Number(e.target.value) || 0;
      saveAndRender();
      return;
    }

    if (e.target.matches('[data-slot-superimpose]')) {
      const idx = Number(e.target.dataset.slotSuperimpose);
      team.slots[idx].superimpose = Number(e.target.value) || 1;
      saveAndRender();
      return;
    }

    if (e.target.matches('[data-slot-advance]')) {
      const idx = Number(e.target.dataset.slotAdvance);
      team.slots[idx].advancePreset = e.target.value || 'none';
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

  // =========================================================
  // Carregamento Unificado dos Catálogos
  // =========================================================
  async function load({ forceRefresh = false } = {}) {
    if (loaded && !forceRefresh) {
      render();
      return;
    }
    if (loadPromise && !forceRefresh) return loadPromise;

    loadPromise = (async () => {
      setStatus('Preparando Bancada de Times e carregando catálogos...');
      try {
        await ensureCatalogsLoaded();

        const [sigObj, cRulesObj, lcRulesObj, rRulesObj] = await Promise.all([
          loadLocalJson('./data/signature_cones.json').catch(() => ({ byCharacter: {} })),
          loadLocalJson('./data/character_rules.json').catch(() => ({ characters: {} })),
          loadLocalJson('./data/cone_rules.json').catch(() => ({ cones: {} })),
          loadLocalJson('./data/relic_rules.json').catch(() => ({ sets: {} }))
        ]);

        signatureCones = sigObj.byCharacter || {};
        charRules = cRulesObj.characters || {};
        coneRules = lcRulesObj.cones || {};
        relicRules = rRulesObj.sets || {};

        const rosterCompact = readCompactCache('roster');
        const conesCompact = readCompactCache('cones');
        const relicsCompact = readCompactCache('relics');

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
        setStatus(`Não foi possível inicializar a Bancada (${err.message}).`, true);
      } finally {
        loadPromise = null;
      }
    })();

    return loadPromise;
  }

  return { load, render, isLoaded: () => loaded };
}
