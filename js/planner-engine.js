import { prepareEquipment, applyEquipment } from './equipment.js?v=29';
import { verifyEngineIntegrity } from './catalog-resolver.js?v=29';
import { ID, BINDINGS } from './engine-contract.js?v=29';
import { inspectSlot, note, sourceOf, stateOf } from './coverage.js?v=29';

export const CYRENE_ODES_SUMMARY = {
  [ID.aglaea]: {
    title: 'Ode ao Romance',
    effect: 'Maximiza a VEL acumulada do Memoespírito e recupera 70 de Energia após ataque conjunto. Na postura, concede +72% de Dano e 36% de Ignorar DEF.'
  },
  [ID.tribbie]: {
    title: 'Ode à Passagem',
    effect: 'Permite ignorar 12% da DEF inimiga. Quando o Ataque Extra da Tribbie aciona o dano adicional da zona, dispara uma ocorrência extra desse dano.'
  },
  [ID.mydei]: {
    title: 'Ode ao Conflito',
    effect: 'Em Vingança, dispara a Perícia máxima sem consumir Carga com +200% de Dano CRIT. Fora do estado, avança a ação do Mydei em 100%.'
  },
  [ID.anaxa]: {
    title: 'Ode à Razão',
    effect: 'Recupera 1 Ponto de Perícia, avança Anaxa e acrescenta 3 acertos à Perícia por 1 rodada, fortalecendo aliados da Erudição.'
  },
  [ID.cipher]: {
    title: 'Ode à Trapaça',
    effect: 'Aumenta o Dano da Cipher em +36% e reduz a DEF do alvo principal em 20% e a dos demais inimigos em 12%.'
  },
  [ID.castorice]: {
    title: 'Ode à Vida e à Morte',
    effect: 'Permite acumular o recurso do dragão até 200% e converte o excedente em dano ampliado na despedida do Memoespírito.'
  },
  [ID.phainon]: {
    title: 'Ode ao Portador do Mundo',
    effect: 'Concede 6 cargas e renova turnos da transformação. Cargas acima de 12 concedem até +72% de Dano CRIT durante a transformação.'
  },
  [ID.hyacine]: {
    title: 'Ode ao Céu',
    effect: 'Restaura 24 de Energia para Hyacine e amplia o registro de cura que determina o dano do Memoespírito Ica.'
  },
  [ID.hysilens]: {
    title: 'Ode ao Oceano',
    effect: 'Após atacar, recupera 60 de Energia uma vez, ganha +60% de Dano e passa a detonar efeitos de DoT com Básico e Perícia.'
  },
  [ID.cerydra]: {
    title: 'Ode à Lei',
    effect: 'Concede +30% de Dano CRIT ao aliado marcado e recupera 1 carga da Cerydra após a repetição da Perícia.'
  },
  [ID.evernight]: {
    title: 'Ode ao Tempo',
    effect: 'Reforça o golpe de despedida de Evey e soma ao bônus da Perícia mais 12% do Dano CRIT da Noite Eterna.'
  },
  [ID.danhengpt]: {
    title: 'Ode à Terra',
    effect: 'Avança o dragão em 100%. As próximas 3 ações ofensivas ganham dano adicional conforme o escudo do parceiro vinculado.'
  },
  [ID.playergirl4]: {
    title: 'Ode à Criação',
    effect: 'Desbravadora (Recordação) e Mem ganham ATQ (22% dos PV de Demiurgo) e Chance de CRIT. Básico Aprimorado concede turno extra à Demiurgo.'
  }
};

const STAT_BUCKET_KEY = {
  hpPct: 'hp',
  hpTotalPct: 'hp',
  hpFlat: 'hp',
  atkPct: 'atk',
  atkFlat: 'atk',
  defZero: 'def',
  spdPct: 'spd',
  spdFlat: 'spd',
  critRate: 'critRate',
  critDmg: 'critDmg',
  breakEffect: 'breakEffect',
  err: 'err',
  ehr: 'ehr',
  effRes: 'effRes',
  dmgBonus: 'elemDmg'
};

export function createEmptySlot() {
  return {
    charId: null,
    eidolon: 0,
    exEidolon: false,
    coneId: null,
    superimpose: 1,
    relic1Id: null,
    relic2Id: null,
    planarId: null,
    stats: {
      hp: null,
      atk: null,
      def: null,
      spd: null,
      critRate: null,
      critDmg: null,
      breakEffect: null,
      err: null,
      ehr: null,
      effRes: null,
      elemDmg: null
    }
  };
}

export function createDefaultTeam(name = 'Time 1') {
  return {
    id: `team_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    carrySlot: 0,
    teamMode: 'hypercarry',
    enemy: {
      level: 95,
      res: 0,
      broken: false
    },
    slots: [createEmptySlot(), createEmptySlot(), createEmptySlot(), createEmptySlot()]
  };
}

export function createMydeiRealTeam() {
  return {
    id: `team_mydei_real_${Date.now()}`,
    name: 'Mydei • Conta Real',
    carrySlot: 0,
    teamMode: 'hypercarry',
    enemy: {
      level: 95,
      res: 0,
      broken: false
    },
    slots: [
      {
        charId: ID.mydei,
        eidolon: 1,
        coneId: ID.blood,
        superimpose: 1,
        relic1Id: ID.scholar,
        relic2Id: null,
        planarId: ID.bones,
        stats: {
          hp: 9390,
          atk: 1473,
          def: 686,
          spd: 100,
          critRate: 54.4,
          critDmg: 202.6,
          breakEffect: 23.9,
          err: 100,
          ehr: 0,
          effRes: 0,
          elemDmg: 0
        }
      },
      {
        charId: ID.tribbie,
        eidolon: 1,
        coneId: ID.flower,
        superimpose: 1,
        relic1Id: ID.poet,
        relic2Id: null,
        planarId: ID.bones,
        stats: {
          hp: 6479,
          atk: 1726,
          def: 1230,
          spd: 90,
          critRate: 67.2,
          critDmg: 187.4,
          breakEffect: 0,
          err: 119.4,
          ehr: 0,
          effRes: 0,
          elemDmg: 10
        }
      },
      {
        charId: ID.cyrene,
        eidolon: 2,
        coneId: ID.love,
        superimpose: 1,
        relic1Id: ID.rebuild,
        relic2Id: null,
        planarId: ID.amphoreus,
        stats: {
          hp: 6794,
          atk: 1422,
          def: 1349,
          spd: 174.11,
          critRate: 41.7,
          critDmg: 170.8,
          breakEffect: 0,
          err: 100,
          ehr: 0,
          effRes: 0,
          elemDmg: 0
        }
      },
      {
        charId: ID.hyacine,
        eidolon: 1,
        coneId: ID.rainbow,
        superimpose: 1,
        relic1Id: ID.goddess,
        relic2Id: null,
        planarId: ID.tree,
        stats: {
          hp: 4824,
          atk: 1355,
          def: 1591,
          spd: 211.13,
          critRate: 5,
          critDmg: 60,
          breakEffect: 0,
          err: 119.4,
          ehr: 0,
          effRes: 29.2,
          elemDmg: 0
        }
      }
    ]
  };
}

const ownHp = label => label==='PV máximos' || label==='PV perdidos';
export function buildFlags(rule) {
  const scales = [...(rule?.scaling || []), ...(rule?.secondaryScaling || [])];
  const isHpScaler = scales.some(ownHp);
  const isDefScaler = scales.some((s) => /DEF/i.test(s));
  const isBreak = scales.some((s) => /Quebra/i.test(s));
  const isDps = rule?.role === 'DPS' || rule?.role === 'Dano e suporte';
  const isSupport = rule?.role === 'Suporte' || rule?.role === 'Sustentação';
  const isCritSupport = isSupport && scales.includes('Dano CRIT');
  return {isHpScaler,isDefScaler,isBreak,isCritSupport,isDps,isSupport};
}

export function estimateDefaultBuildStats(char, cone, rule) {
  if (!char) {
    return {
      hp: 0,
      atk: 0,
      def: 0,
      spd: 0,
      critRate: 5,
      critDmg: 50,
      breakEffect: 0,
      err: 100,
      ehr: 0,
      effRes: 0,
      elemDmg: 0
    };
  }
  const baseHp = (char.stats80?.hp || 1000) + (cone?.stats80?.hp || 0);
  const baseAtk = (char.stats80?.atk || 500) + (cone?.stats80?.atk || 0);
  const baseDef = (char.stats80?.def || 400) + (cone?.stats80?.def || 0);
  const baseSpd = char.stats80?.spd || 100;

  const {isHpScaler,isDefScaler,isBreak,isCritSupport,isDps,isSupport} = buildFlags(rule);
  const isSlowBuild = char.id === ID.mydei || char.id === ID.castorice;

  return {
    hp: baseHp * (isHpScaler ? 2.45 : 1.35) + 705,
    atk: baseAtk * (isDps && !isHpScaler && !isDefScaler ? 1.85 : 1.25) + 352,
    def: baseDef * (isDefScaler ? 2.4 : 1.15),
    spd: isSlowBuild ? baseSpd : baseSpd + (isDps ? 25 : 34),
    critRate: isDps && !isBreak ? 70 : 15,
    critDmg: isCritSupport ? 210 : isDps && !isBreak ? 160 : 60,
    breakEffect: isBreak ? 200 : 15,
    err: isSupport ? 119.4 : 100,
    ehr: 0,
    effRes: isSupport ? 30 : 10,
    elemDmg: isDps && !isHpScaler && !isBreak ? 38.8 : 0
  };
}

function getPrimaryScalingStat(rule) {
  const main = rule?.scaling || [];
  if (main.some(ownHp)) return { key: 'hp', label: 'PV' };
  if (main.some((s) => /DEF/i.test(s))) return { key: 'def', label: 'DEF' };
  return { key: 'atk', label: 'ATQ' };
}

function createLayerBucket(build) {
  return {
    hp: build.hp,
    atk: build.atk,
    def: build.def,
    spd: build.spd,
    critRate: build.critRate,
    critDmg: build.critDmg,
    breakEffect: build.breakEffect,
    err: build.err,
    ehr: build.ehr,
    effRes: build.effRes,
    elemDmg: build.elemDmg,
    dmgBonus: build.elemDmg,
    resPen: 0,
    resShred: 0,
    defShred: 0,
    defIgnore: 0,
    vuln: 0,
    breakVuln: 0, critReceived:0, breakDmg:0, healing:0,
    trueDmg: 0
  };
}

function createStatSources() {
  return {
    hp: [],
    atk: [],
    def: [],
    spd: [],
    critRate: [],
    critDmg: [],
    breakEffect: [],
    err: [],
    ehr: [],
    effRes: [],
    elemDmg: [],
    other: []
  };
}

function round1(n) {
  return Math.round((Number(n) || 0) * 10) / 10;
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function computeEffectiveLayers(combat, primaryStat, enemy) {
  const attackerLv = 80;
  const enemyLv = Number(enemy?.level) || 95;
  const enemyRes = Number(enemy?.res) || 0;
  const isBroken = Boolean(enemy?.broken);

  const baseStatValue = combat[primaryStat.key] || 0;
  const defShredEff = Math.min(100, combat.defShred);
  const defIgnoreEff = Math.min(100, combat.defIgnore);
  const totalDefPen = Math.min(100, combat.defShred + combat.defIgnore);
  const defMult =
    (attackerLv + 20) / ((enemyLv + 20) * (1 - totalDefPen / 100) + (attackerLv + 20));

  const resMult = Math.min(2.0, Math.max(0.1, 1 - (enemyRes - combat.resPen - combat.resShred) / 100));
  const dmgMult = 1 + combat.dmgBonus / 100;
  const vulnMult = 1 + combat.vuln / 100;
  const effCritRate = Math.min(100, Math.max(0, combat.critRate));
  const critMult = 1 + (effCritRate / 100) * ((combat.critDmg + combat.critReceived) / 100);
  const toughnessMult = isBroken ? 1.0 : 0.9;
  const trueDmgMult = 1 + combat.trueDmg / 100;

  const effectiveIndex =
    baseStatValue * dmgMult * critMult * defMult * resMult * vulnMult * toughnessMult * trueDmgMult;

  return {
    primaryStat,
    baseStatValue,
    defShredEff: round1(defShredEff),
    defIgnoreEff: round1(defIgnoreEff),
    totalDefPen: round1(totalDefPen),
    defOverflow: combat.defShred + combat.defIgnore > 100.05,
    defMult: round2(defMult),
    totalResPen: round1(combat.resPen + combat.resShred),
    resPenEff: round1(combat.resPen),
    resShredEff: round1(combat.resShred),
    resMult: round2(resMult),
    dmgMult: round2(dmgMult),
    vulnEff: round1(combat.vuln),
    vulnMult: round2(vulnMult),
    trueDmgEff: round1(combat.trueDmg),
    trueDmgMult: round2(trueDmgMult),
    effCritRate: round1(effCritRate),
    critMult: round2(critMult),
    toughnessMult,
    effectiveIndex: Math.round(effectiveIndex)
  };
}

export function getSetBonusSummary(setId, relicRules, relicsMap) {
  if (!setId) return null;
  const set = relicsMap.get(String(setId));
  const rule = relicRules[String(setId)];
  const lines = ['Estáticos de ficha conforme o modo selecionado'];
  return {
    name: set?.name || `Conjunto ${setId}`,
    engineNote: rule?.engineNote || (set?.desc?.[0] || 'Sem regra extra no motor.'),
    lines,
    stackKey: rule?.stackKey || null
  };
}

export function evaluateTeam({ team, catalog }) {
  const integrity = verifyEngineIntegrity(catalog);
  if (!integrity.valid) return {
    state:'invalid', blocked:true, integrity, carry:null, comparisonKey:null, slots:[],
    coverage:integrity.errors.map(reason => ({source:'Catálogo', state:'invalid',reason}))
  };
  const { charsMap, conesMap, relicsMap, rules, raw } = catalog;
  const { characters:charRules } = rules;
  const skill = (id, level) => raw.character_skills[id].params[level-1];
  const trace = id => raw.character_skill_trees[id].params[0];
  const carryIndex = Math.min(3, Math.max(0, Number(team.carrySlot) || 0));
  const isDoubleDps = team.teamMode === 'double_dps';
  const enemy = {
    level: Number(team.enemy?.level) || 95,
    res: Number(team.enemy?.res ?? 0),
    broken: Boolean(team.enemy?.broken)
  };

  // Normalização transitória. Saves antigos continuam exportáveis sem regravação.
  const slotData = team.slots.map((saved, idx) => {
    const slot = { ...createEmptySlot(), ...saved };
    for (const key of ['charId','coneId','relic1Id','relic2Id','planarId'])
      if (slot[key] != null) slot[key] = String(slot[key]);
    slot.field ??= slot.charId === ID.mortenaxblade;
    slot.birds ??= 0;
    slot.vibes ??= 0;
    slot.combustion ??= true;
    slot.sheetMode ??= 'equipped';
    slot.attackType ??= 'general';
    slot.hasSummon ??= false;
    slot.memoActive ??= false;
    slot.eidolon = Number(slot.eidolon);
    slot.superimpose = Number(slot.superimpose);
    const char = slot.charId ? charsMap.get(String(slot.charId)) || null : null;
    const cone = slot.coneId ? conesMap.get(String(slot.coneId)) || null : null;
    const rule = slot.charId ? charRules[String(slot.charId)] || null : null;
    const defaults = estimateDefaultBuildStats(char, cone, rule);

    const build = {
      hp: slot.stats?.hp ?? defaults.hp,
      atk: slot.stats?.atk ?? defaults.atk,
      def: slot.stats?.def ?? defaults.def,
      spd: slot.stats?.spd ?? defaults.spd,
      critRate: slot.stats?.critRate ?? defaults.critRate,
      critDmg: slot.stats?.critDmg ?? defaults.critDmg,
      breakEffect: slot.stats?.breakEffect ?? defaults.breakEffect,
      err: slot.stats?.err ?? defaults.err,
      ehr: slot.stats?.ehr ?? defaults.ehr,
      effRes: slot.stats?.effRes ?? defaults.effRes,
      elemDmg: slot.stats?.elemDmg ?? defaults.elemDmg
    };
    if (char?.maxSp === 0) build.err = 0;
    const baseHp = (char?.stats80?.hp || 0) + (cone?.stats80?.hp || 0);
    const baseAtk = (char?.stats80?.atk || 0) + (cone?.stats80?.atk || 0);
    const baseDef = (char?.stats80?.def || 0) + (cone?.stats80?.def || 0);
    const baseSpd = char?.stats80?.spd || 100;

    return {
      index: idx,
      slot, input:{...build}, equipment:[], setRules:[], coverage: [], memoBonuses: {critRate:0,critDmg:0,dmgBonus:0,healing:0,hpPct:0,defIgnore:0},
      estimated: Object.keys(defaults).some(k => slot.stats?.[k] == null),
      char,
      cone,
      rule,
      isCarry: idx === carryIndex,
      primaryStat: getPrimaryScalingStat(rule),
      base: { hp: baseHp, atk: baseAtk, def: baseDef, spd: baseSpd },
      build,
      solo:null, combat:null,
      soloSources: [],
      buffSources: [],
      statSources: createStatSources(),
      warnings: [],
      critCappedNatural: false
    };
  });

  for (const s of slotData) {
    inspectSlot(s,catalog);
    if (stateOf(s.coverage)!=='invalid') prepareEquipment(s,slotData);
    s.solo=createLayerBucket(s.build);
    s.combat=createLayerBucket(s.build);
  }
  // Ordem canônica para efetuar somas. Seletores posicionais usam sempre slotData.
  const activeSlots = slotData.filter(s => s.char && stateOf(s.coverage) !== 'invalid')
    .sort((a,b) => a.char.id.localeCompare(b.char.id));
  const conflicts = [];
  const buildWarnings = [];
  const synergies = [];
  const cyreneOdes = [];
  const speedNotes = [];

  const applyStatToBucket = (target, bucket, stat, value) => {
    if (!target?.char || (stat === 'err' && target.char.maxSp === 0)) return;
    if (stat === 'defZero') {
      bucket.def = 0;
      return;
    }
    if (!value) return;
    // Mantém os centésimos das curvas e as frações da base até a exibição.
    const map = {atkPct:'atk',atkFlat:'atk',hpPct:'hp',hpFlat:'hp',hpTotalPct:'hp',
      spdPct:'spd',spdFlat:'spd'};
    const key=map[stat] ?? stat;
    if (!Object.hasOwn(bucket,key)) throw new Error('Atributo sem camada '+stat);
    const delta=stat==='hpTotalPct' ? bucket.hp*value/100 :
      stat.endsWith('Pct') ? target.base[key]*value/100 : value;
    bucket[key]=Number((bucket[key]+delta).toFixed(10));
    if(stat==='dmgBonus') bucket.elemDmg=bucket.dmgBonus;
  };

  const formatEffectText = (stat, value) => {
    if (stat === 'defZero') return 'DEF mantida em 0';
    const cleanVal = Number(value).toLocaleString('pt-BR',{maximumFractionDigits:4});
    const map = {
      atkPct: `+${cleanVal}% ATQ`,
      atkFlat: `+${Math.round(value)} ATQ`,
      hpPct: `+${cleanVal}% PV`,
      hpTotalPct: `+${cleanVal}% PV Máx. Total`,
      hpFlat: `+${Math.round(value)} PV`,
      spdPct: `+${cleanVal}% VEL`,
      spdFlat: `+${cleanVal} VEL`,
      critRate: `+${cleanVal}% Chance de CRIT`,
      critDmg: `+${cleanVal}% Dano CRIT`,
      breakEffect: `+${cleanVal}% Efeito de Quebra`,
      err: `+${cleanVal}% Reg. Energia`,
      ehr: `+${cleanVal}% Acerto de Efeito`,
      effRes: `+${cleanVal}% RES a Efeito`,
      dmgBonus: `+${cleanVal}% Dano`,
      resPen: `+${cleanVal}% PEN de RES`,
      resShred: `-${cleanVal}% RES`,
      defShred: `-${cleanVal}% Red. DEF`,
      defIgnore: `+${cleanVal}% Ignorar DEF`,
      vuln: `+${cleanVal}% Vulnerabilidade`,
      trueDmg: `+${cleanVal}% Dano Verdadeiro`,
      healing: `+${cleanVal}% Cura Realizada`,
      critReceived: `+${cleanVal}% Dano CRIT recebido`,
      breakDmg: `+${cleanVal}% Dano de Quebra`,
      breakVuln: `+${cleanVal}% Vulnerabilidade a Quebra`
    };
    return map[stat] || String(value);
  };

  const recordStatSource = (target, stat, value, sourceLabel, ownerName, scope) => {
    const effectText = formatEffectText(stat, value);
    const bucketKey = STAT_BUCKET_KEY[stat] || 'other';
    target.statSources[bucketKey].push({
      source: sourceLabel,
      ownerName,
      effect: effectText,
      scope
    });
    const line = `[${ownerName}] ${sourceLabel}: ${effectText}`;
    target.buffSources.push(line);
    return line;
  };

  const addSoloBuff = (target, stat, value, sourceLabel) => {
    if (!target || !target.char) return;
    if (stat !== 'defZero' && !value) return;
    applyStatToBucket(target, target.solo, stat, value);
    applyStatToBucket(target, target.combat, stat, value);
    const line = recordStatSource(target, stat, value, sourceLabel, sourceOf(target.char), 'próprio');
    target.soloSources.push(line);
  };

  const addTeamBuff = (target, stat, value, sourceLabel, ownerName) => {
    if (!target?.char || !value || (stat === 'err' && target.char.maxSp === 0)) return;
    applyStatToBucket(target, target.combat, stat, value);
    recordStatSource(
      target,
      stat,
      value,
      sourceLabel,
      ownerName || target.char.displayName,
      ownerName === sourceOf(target.char) ? 'próprio' : 'equipe'
    );
  };

  const applyToTeam = (stat, value, sourceLabel, ownerName) => {
    activeSlots.forEach((t) => addTeamBuff(t, stat, value, sourceLabel, ownerName));
  };

  const pushWarning = (slotObj, message) => {
    slotObj.warnings.push(message);
    buildWarnings.push({
      charName: slotObj.char.displayName,
      message
    });
  };

  const carrySlotObj = activeSlots.includes(slotData[carryIndex]) ? slotData[carryIndex] : activeSlots[0] || null;
  const targetSlotsForSingleBuff = isDoubleDps
    ? activeSlots.filter((s) => s.rule?.role === 'DPS' || s.rule?.role === 'Dano e suporte')
    : carrySlotObj
      ? [carrySlotObj]
      : [];

  // Bônus diretos dos personagens.
  const teamIds = new Set(activeSlots.map((s) => s.char.id));
  const eruditionCount = activeSlots.filter((s) => s.char.path === 'Mage').length;
  const nihilityCount = activeSlots.filter((s) => s.char.path === 'Warlock').length;
  const elationCount = activeSlots.filter((s) => s.char.path === 'Elation').length;
  const chrysosSlots = activeSlots.filter((s) => s.rule?.group === 'chrysos');
  const hasCyrene = teamIds.has(ID.cyrene);

  for (const s of activeSlots) {
    const id = s.char.id;
    const e = Number(s.slot.eidolon) || 0;
    const name = sourceOf(s.char);

    if (id === ID.hyacine) {
      addSoloBuff(s, 'critRate', 100, 'Rastro (100% garantido)');
      applyToTeam('hpPct', 30, 'Suprema', name);
      applyToTeam('hpFlat', 600, 'Suprema', name);
      if (e >= 1) applyToTeam('hpPct', 50, 'E1', name);
    }

    if (id === ID.cyrene) {
      addSoloBuff(s, 'critRate', 50, 'Suprema');
      addSoloBuff(s, 'hpPct', 24, 'Demiurgo');
      applyToTeam('dmgBonus', 20, 'Talento', name);
      applyToTeam('trueDmg', 24, 'Zona', name);
      if (e >= 2) {
        const odeTargets = Math.min(4, Math.max(1, chrysosSlots.length));
        applyToTeam('trueDmg', odeTargets * 6, `E2 (${odeTargets} Odes)`, name);
      }
    }

    if (id === ID.tribbie) {
      addSoloBuff(s, 'dmgBonus', 216, 'Rastro (3× Ataque Extra)');
      applyToTeam('resPen', 24, 'Perícia', name);
      applyToTeam('vuln', 30, 'Suprema', name);
      if (e >= 1) applyToTeam('trueDmg', 24, 'E1', name);
      if (hasCyrene) note(s,s.char,'partial','Ode à Passagem • nível e ativação pendentes');
    }

    if (id === ID.sunday) {
      targetSlotsForSingleBuff.forEach((t) => {
        if (t === s) return;
        addTeamBuff(t, 'critRate', 20, 'Perícia', name);
        addTeamBuff(t, 'dmgBonus', 30, 'Perícia', name);
        if (e >= 1) addTeamBuff(t, 'defIgnore', 16, 'E1', name);
      });
    }

    if (id === ID.sparkle) {
      applyToTeam('atkPct', 15, 'Talento', name);
      applyToTeam('dmgBonus', 18, 'Aura', name);
    }

    if (id === ID.bronya) {
      applyToTeam('atkPct', 55, 'Técnica', name);
      targetSlotsForSingleBuff.forEach((t) => {
        if (t !== s) addTeamBuff(t, 'dmgBonus', 66, 'Perícia', name);
      });
    }

    if (id === ID.robin) {
      applyToTeam('dmgBonus', 50, 'Concerto', name);
      if (e >= 1) applyToTeam('resPen', 24, 'E1', name);
    }

    if (id === ID.ruanmei) {
      activeSlots.forEach((t) => {
        if (t !== s) addTeamBuff(t, 'spdPct', 10, 'Melodia', name);
      });
      applyToTeam('dmgBonus', 100 * skill(BINDINGS.ruanmei.skills[0],10)[0], 'Perícia • Tom Acima', name);
      applyToTeam('resPen', 25, 'Suprema', name);
      applyToTeam('breakEffect', 20, 'Talento', name);
      if (e >= 1) applyToTeam('defIgnore', 20, 'E1', name);
    }

    if (id === ID.cerydra) {
      targetSlotsForSingleBuff.forEach((t) => {
        if (t === s) return;
        addTeamBuff(t, 'spdFlat', 20, 'Mérito Militar', name);
      });
      addSoloBuff(s, 'spdFlat', 20, 'Mérito Militar');
    }

    if (id === ID.playergirl4) {
      targetSlotsForSingleBuff.forEach((t) => {
        if (t === s) return;
        addTeamBuff(t, 'trueDmg', 30, 'Suporte da Mem', name);
        if (e >= 1) addTeamBuff(t, 'critRate', 10, 'E1', name);
      });
    }

    if (id === ID.playergirl3) {
      applyToTeam('breakEffect', 30, 'Suprema', name);
    }

    if (id === ID.cipher) applyToTeam('vuln', 40, 'Aura', name);
    if (id === ID.dahlia) {
      applyToTeam('defShred', 18, 'Zona', name);
    }
    if (id === ID.fuxuan) {
      applyToTeam('critRate', 12, 'Matriz', name);
    }
    if (id === ID.pela) applyToTeam('defShred', 40, 'Suprema', name);
    if (id === ID.silverwolf) applyToTeam('defShred', 45, 'Suprema', name);
    if (id === ID.jiaoqiu) applyToTeam('vuln', 35, 'Suprema', name);

    if (id === ID.mortenaxblade && s.slot.field) {
      const ult = skill(BINDINGS.mortenaxblade.skills[0],10);
      const field = trace(BINDINGS.mortenaxblade.skill_trees[0]);
      applyToTeam('defShred',100*ult[6],'Abraço • Suprema',name);
      applyToTeam('vuln',100*ult[3],'Abraço • Suprema',name);
      addSoloBuff(s,'critRate',100*ult[1],'Fúria Infinita');
      addSoloBuff(s,'critDmg',100*ult[2],'Fúria Infinita');
      applyToTeam('dmgBonus',100*field[0],'Campo',name);
      if (nihilityCount === 1) addSoloBuff(s,'dmgBonus',100*field[2],'Campo • único de Inexistência');
      else note(s,s.char,'inactive','Bônus exclusivo de Suprema fora do índice geral');
      if (e >= 1) applyToTeam('resShred',20,'E1 • Campo',name);
    }
    if (id === ID.sam && s.slot.combustion) {
      const value = skill(BINDINGS.sam.skills[0],10)[0] * 100;
      addSoloBuff(s,'breakVuln',value,'Combustão Completa • ataque aprimorado');
      note(s,s.char,'covered','+' + value + '% Vulnerabilidade a Quebra • apenas SAM, fora do índice geral');
    }
    if (id === ID.robinsummeretto) {
      const [talentId,memoId] = BINDINGS.robinsummeretto.skills;
      const talent = skill(talentId,10);
      const memo = skill(memoId,6);
      if (s.slot.field) {
        applyToTeam('defIgnore',100*(talent[7]+s.slot.vibes*talent[8]),'Campo ['+talentId+']',name);
        const agitation = round1(100 * (memo[0] + s.slot.vibes * memo[1]));
        addSoloBuff(s,'dmgBonus',agitation,'Agitação ['+memoId+']');
        s.memoBonuses.dmgBonus = agitation;
        note(s,s.char,'covered','Agitação • +' + agitation + '% de Dano somente para Robin e os Pássaros');
      }
      if (s.slot.birds) applyToTeam('vuln',100*memo[1+s.slot.birds],'Pássaros ['+memoId+']',name);
      if (e >= 2) applyToTeam('resPen',s.rule.e2.resPen,'E2 ['+s.rule.e2.source+']',name);
    }

    if (id === ID.castorice) applyToTeam('resShred', 20, 'Campo', name);

    if (id === ID.acheron) {
      addSoloBuff(s, 'resPen', 20, 'Suprema');
      addSoloBuff(s, 'dmgBonus', 90, 'Rastro');
      const otherNihility = nihilityCount - 1;
      const needed = e >= 2 ? 1 : 2;
      if (otherNihility < needed) {
        pushWarning(s, `Precisa de ${needed} aliado(s) de Inexistência (atual: ${otherNihility})`);
      }
    }

    if (id === ID.anaxa) {
      if (eruditionCount === 1) addSoloBuff(s, 'critDmg', 140, '1 Erudição');
      else if (eruditionCount >= 2) applyToTeam('dmgBonus', 50, '2+ Erudição', name);
      addSoloBuff(s, 'defIgnore', 28, 'Fraquezas');
    }

    if (id === ID.theherta && eruditionCount >= 2) {
      applyToTeam('critDmg', 80, '2+ Erudição', name);
    }
  }

  const afterConversion = applyEquipment(activeSlots,slotData,conflicts,
    {addSoloBuff,addTeamBuff,formatEffectText});

  // 7. Limiares dinâmicos após os bônus diretos. Poetisa usa a ficha pré-batalha.
  for (const s of activeSlots) {
    const name = sourceOf(s.char);
    const id = s.char.id;
    if (id === ID.cyrene) {
      const [limit,perSpeed,cap,bonus] = trace(BINDINGS.cyrene.skill_trees[0]);
      if (s.combat.spd >= limit) {
        applyToTeam('dmgBonus',bonus*100,'180+ VEL',name);
        const excess = Math.min(cap,Math.floor(s.combat.spd-limit));
        if (excess > 0) addSoloBuff(s,'resPen',excess*perSpeed*100,'180+ VEL');
      } else note(s,s.char,'inactive','Rastro de VEL • abaixo de 180 em combate');
    }
    if (id === ID.hyacine && s.combat.spd > 200) addSoloBuff(s,'hpPct',20,'200+ VEL');
    if (id === ID.ruanmei) {
      const dmg = Math.min(36,Math.max(0,Math.floor((s.combat.breakEffect-120)/10)*6));
      if (dmg) applyToTeam('dmgBonus',dmg,'Rastro',name);
    }
  }

  // 8. Cada repasse lê o mesmo estado imutável, sem consumir repasses anteriores.
  for (const s of activeSlots) s.preConv = Object.freeze({...s.combat});
  for (const s of activeSlots) {
    const name = sourceOf(s.char);
    const id = s.char.id;
    if (id === ID.sunday || id === ID.sparkle || id === ID.cerydra) {
      for (const t of targetSlotsForSingleBuff) {
        if (t === s && id !== ID.sparkle) continue;
        if (id === ID.sunday) addTeamBuff(t,'critDmg',s.preConv.critDmg * 0.3 + 12,'Beatificado',name);
        if (id === ID.sparkle) addTeamBuff(t,'critDmg',s.preConv.critDmg * 0.24 + 45,'Perícia',name);
        if (id === ID.cerydra) addTeamBuff(t,'atkFlat',s.preConv.atk * 0.24,'Mérito Militar',name);
      }
    }
    if (id === ID.bronya) applyToTeam('critDmg',s.preConv.critDmg * 0.16 + 20,'Suprema',name);
    if (id === ID.robin) applyToTeam('atkFlat',s.preConv.atk * 0.228 + 200,'Concerto',name);
    if (id === ID.playergirl4) applyToTeam('critDmg',s.preConv.critDmg * 0.12 + 24,'Mem',name);
    if (id === ID.playergirl3 && s.slot.eidolon >= 4) {
      for (const t of activeSlots)
        if (t !== s) addTeamBuff(t,'breakEffect',s.preConv.breakEffect * 0.15,'E4',name);
    }
    if (id === ID.dahlia) applyToTeam('breakEffect',s.preConv.breakEffect * 0.24 + 50,'Zona',name);
    if (id === ID.fuxuan) applyToTeam('hpFlat',s.preConv.hp * 0.06,'Matriz',name);
    if (id === ID.robinsummeretto) {
      const target = slotData[s.slot.robinTarget];
      if (s.slot.robinTarget == null || s.slot.robinTarget === '') {
        note(s,s.char,'partial','Acordes Dissonantes • indique quem gerou Vibrações');
      } else if (s.slot.robinTarget === -1) {
        note(s,s.char,'inactive','Acordes Dissonantes • sem ativação');
      } else if (!target?.preConv || target === s) {
        note(s,s.char,'invalid','Alvo de Vibrações indisponível');
      } else {
        const [atk,perAtk,cd,perCd] = trace(BINDINGS.robinsummeretto.skill_trees[0]);
        const higher = target.preConv.atk > s.preConv.atk;
        const value = higher ? (atk + s.slot.vibes * perAtk) * s.preConv.hp : (cd + s.slot.vibes * perCd) * 100;
        addTeamBuff(target,higher?'atkFlat':'critDmg',value,'Acordes Dissonantes',name);
        note(s,s.char,'covered','Rastro • ' + sourceOf(target.char) + (higher?' • ATQ superior':' • ATQ igual ou inferior'));
      }
    }
  }

  for (const s of activeSlots) {
    const id = s.char.id;
    const e = Number(s.slot.eidolon) || 0;

    if (id === ID.mydei) {
      const soloCr = Math.min(48, Math.max(0, Math.floor((s.preConv.hp - 4000) / 100) * 1.2));
      if (soloCr > 0) addSoloBuff(s, 'critRate', soloCr, 'PV → Chance de CRIT');
      addSoloBuff(s, 'hpTotalPct', 50, 'Vingança');
      addSoloBuff(s, 'defZero', 1, 'Vingança');
      if (e >= 2) addSoloBuff(s, 'defIgnore', 15, 'E2');
      if (hasCyrene) note(s,s.char,'inactive','Ode ao Conflito • CRIT exclusivo de Deicida fora do índice geral');
    }
  }

  const tribbieSlot = activeSlots.find((s) => s.char.id === ID.tribbie);
  if (tribbieSlot) {
    const sumAlliesHp = activeSlots.reduce((acc, s) => acc + s.preConv.hp, 0);
    const bonusHp = Math.round(sumAlliesHp * 0.09);
    if (bonusHp > 0) addTeamBuff(tribbieSlot, 'hpFlat', bonusHp, 'Zona (+9% PV Time)', sourceOf(tribbieSlot.char));
  }

  afterConversion();
  for (const s of activeSlots) {
    s.soloLayers = computeEffectiveLayers(s.solo, s.primaryStat, enemy);
    s.layers = computeEffectiveLayers(s.combat, s.primaryStat, enemy);

    s.naturalCap = s.char.id===ID.hyacine || s.char.id===ID.cerydra;
    if (s.naturalCap) {
      s.critCappedNatural = s.combat.critRate >= 100 && s.combat.critRate <= 105.5;
      if (s.combat.critRate > 105.5) {
        pushWarning(
          s,
          `Chance de CRIT em ${s.combat.critRate.toFixed(1)}% (+${(s.combat.critRate - 105).toFixed(1)} p.p. em relíquias/buffs desperdiçado além dos 100% do Rastro)`
        );
      }
    } else if (s.combat.critRate > 100.5) {
      pushWarning(
        s,
        `Chance de CRIT em ${s.combat.critRate.toFixed(1)}% (+${(s.combat.critRate - 100).toFixed(1)} p.p. desperdiçado)`
      );
    }

    if (s.layers.defOverflow) {
      pushWarning(s, `Redução + Ignorar DEF passou de 100% (${round1(s.combat.defShred + s.combat.defIgnore)}%)`);
    }
  }

  if (hasCyrene) {
    const otherHeirs = chrysosSlots.filter((s) => s.char.id !== ID.cyrene);
    otherHeirs.forEach((h) => {
      const ode = CYRENE_ODES_SUMMARY[h.char.id];
      if (ode) cyreneOdes.push({ char: h.char, title: ode.title, effect: ode.effect });
    });
  }

  if (teamIds.has(ID.saber) && teamIds.has(ID.gilgamesh)) {
    synergies.push({
      badge: 'Fate • Dupla',
      color: '#f87171',
      title: 'Saber + Gilgamesh',
      text: 'Ataque Extra conjunto liberado após 8 ataques somados da dupla; Gilgamesh abastece Energia e dobra o multiplicador final da Suprema da Saber.'
    });
  }

  if (teamIds.has(ID.archer) && teamIds.has(ID.tohsakarin)) {
    synergies.push({
      badge: 'Fate • Dupla',
      color: '#f87171',
      title: 'Archer + Rin Tohsaka',
      text: 'Rin compartilha seus bônus pessoais com Archer e ativa o Ataque Extra conjunto ao final da sequência de disparos da Perícia.'
    });
  }

  if (elationCount >= 2 || teamIds.has(ID.nihilux)) {
    const hasPearl = teamIds.has(ID.pearl);
    synergies.push({
      badge: `Euforia (${elationCount}/4)`,
      color: '#eb73cf',
      title: teamIds.has(ID.nihilux) ? 'Núcleo de Euforia • Aeon ★ Aha' : 'Núcleo de Euforia',
      text: hasPearl && elationCount < 4
        ? `Equipe com ${elationCount} unidade(s) da Euforia. Atenção: Pearl precisa de 4 personagens da Euforia para liberar o turno extra completo.`
        : `Equipe com ${elationCount} unidade(s) da Euforia gerando pontos de Piada e acelerando o Instante Aha.`
    });
  }

  if (teamIds.has(ID.kafka) && (teamIds.has(ID.blackswan) || teamIds.has(ID.hysilens))) {
    synergies.push({
      badge: 'DoT',
      color: '#c86be5',
      title: 'Núcleo de Detonação de DoT',
      text: 'Kafka detona os efeitos contínuos ativos e concede +100% de ATQ a cada aliado com 75%+ de Taxa de Acerto de Efeito.'
    });
  }

  if (teamIds.has(ID.dahlia) || teamIds.has(ID.fugue) || teamIds.has(ID.playergirl3)) {
    synergies.push({
      badge: 'Superquebra',
      color: '#de506b',
      title: 'Motor de Superquebra Ativo',
      text: teamIds.has(ID.dahlia)
        ? 'A Dália habilita Superquebra mesmo antes de zerar a barra de Tenacidade inimiga.'
        : 'Superquebra habilitada na equipe sobre inimigos com Fraqueza Quebrada.'
    });
  }

  // 9. Timeline de AV (Ciclo 0 = 150 AV | Ciclo 1 = 250 AV)
  const timeline = [];
  for (const s of activeSlots) {
    const spd = Math.max(1, s.combat.spd || 100);
    const baseAv = 10000 / spd;
    s.av = round2(baseAv);

    let c0Count = 0;
    let c1Count = 0;

    for (let turn = 1; turn <= 5; turn++) {
      const timeAv = baseAv * turn;
      if (timeAv <= 150.05) {
        c0Count++;
        timeline.push({
          slotIndex: s.index,
          char: s.char,
          turn,
          av: round1(timeAv),
          spd: round1(spd)
        });
      }
      if (timeAv <= 250.05) c1Count++;
    }

    s.actionsCycle0 = c0Count;
    s.actionsCycle1 = c1Count;
  }
  timeline.sort((a, b) => a.av - b.av || a.slotIndex - b.slotIndex);

  if (!isDoubleDps && carrySlotObj) {
    const advSupport = activeSlots.find(
      (s) => s !== carrySlotObj && (s.char.id === ID.sunday || s.char.id === ID.bronya)
    );
    if (advSupport) {
      const diff = round2(carrySlotObj.combat.spd - advSupport.combat.spd);
      if (diff < 0 && advSupport.combat.spd < 155) {
        speedNotes.push(
          `Speed Tuning: ${advSupport.char.displayName} (${advSupport.combat.spd} VEL) está ${Math.abs(diff)} VEL à frente de ${carrySlotObj.char.displayName} (${carrySlotObj.combat.spd} VEL) — ajuste -1 VEL quebrado.`
        );
      } else if (diff > 0 && diff <= 3) {
        speedNotes.push(
          `Speed Tuning ideal (-1 VEL): ${carrySlotObj.char.displayName} (${carrySlotObj.combat.spd}) age logo antes de ${advSupport.char.displayName} (${advSupport.combat.spd}).`
        );
      }
    }
  }

  const coverage = slotData.flatMap(s => s.coverage);
  const state = stateOf(coverage);
  const blocked = !carrySlotObj || state === 'invalid' || state === 'partial';
  for (const s of slotData) {
    s.state = stateOf(s.coverage);
    if (blocked) {
      s.layers = { effectiveIndex:null };
      s.soloLayers = { effectiveIndex:null };
    }
  }
  const comparisonKey = blocked ? null : JSON.stringify([catalog.manifest.revision,catalog.manifest.release,
    team.teamMode,carrySlotObj.char.id,enemy,slotData.map(s => s.char ? [s.estimated,s.slot.sheetMode,s.slot.attackType] : null)]);
  return {
    state, coverage, integrity, blocked, comparisonKey,
    enemy,
    teamMode: team.teamMode || 'hypercarry',
    slots: slotData,
    carry: carrySlotObj,
    conflicts,
    buildWarnings,
    synergies,
    cyreneOdes,
    timeline,
    speedNotes
  };
}
