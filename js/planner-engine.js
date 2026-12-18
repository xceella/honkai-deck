// Motor matemático v2.7 do Planejador (Bancada de Times)
// Corrige DEF 0 do Mydei em Vingança, Rastro PEN RES da Cyrene (180+ VEL), Rastro +216% Dano da Tribbie,
// teto natural de Chance de CRIT da Hyacine (5% base + 100% Rastro) e centraliza avisos fora dos cards.

export const CYRENE_ODES_SUMMARY = {
  '1402': {
    title: 'Ode ao Romance',
    effect: 'Maximiza a VEL acumulada do Memoespírito e recupera 70 de Energia após ataque conjunto. Na postura, concede +72% de Dano e 36% de Ignorar DEF.'
  },
  '1403': {
    title: 'Ode à Passagem',
    effect: 'Permite ignorar 12% da DEF inimiga. Quando o Ataque Extra da Tribbie aciona o dano adicional da zona, dispara uma ocorrência extra desse dano.'
  },
  '1404': {
    title: 'Ode ao Conflito',
    effect: 'Em Vingança, dispara a Perícia máxima sem consumir Carga com +200% de Dano CRIT. Fora do estado, avança a ação do Mydei em 100%.'
  },
  '1405': {
    title: 'Ode à Razão',
    effect: 'Recupera 1 Ponto de Perícia, avança Anaxa e acrescenta 3 acertos à Perícia por 1 rodada, fortalecendo aliados da Erudição.'
  },
  '1406': {
    title: 'Ode à Trapaça',
    effect: 'Aumenta o Dano da Cipher em +36% e reduz a DEF do alvo principal em 20% e a dos demais inimigos em 12%.'
  },
  '1407': {
    title: 'Ode à Vida e à Morte',
    effect: 'Permite acumular o recurso do dragão até 200% e converte o excedente em dano ampliado na despedida do Memoespírito.'
  },
  '1408': {
    title: 'Ode ao Portador do Mundo',
    effect: 'Concede 6 cargas e renova turnos da transformação. Cargas acima de 12 concedem até +72% de Dano CRIT durante a transformação.'
  },
  '1409': {
    title: 'Ode ao Céu',
    effect: 'Restaura 24 de Energia para Hyacine e amplia o registro de cura que determina o dano do Memoespírito Ica.'
  },
  '1410': {
    title: 'Ode ao Oceano',
    effect: 'Após atacar, recupera 60 de Energia uma vez, ganha +60% de Dano e passa a detonar efeitos de DoT com Básico e Perícia.'
  },
  '1412': {
    title: 'Ode à Lei',
    effect: 'Concede +30% de Dano CRIT ao aliado marcado e recupera 1 carga da Cerydra após a repetição da Perícia.'
  },
  '1413': {
    title: 'Ode ao Tempo',
    effect: 'Reforça o golpe de despedida de Evey e soma ao bônus da Perícia mais 12% do Dano CRIT da Noite Eterna.'
  },
  '1414': {
    title: 'Ode à Terra',
    effect: 'Avança o dragão em 100%. As próximas 3 ações ofensivas ganham dano adicional conforme o escudo do parceiro vinculado.'
  },
  '8008': {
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
        charId: '1404',
        eidolon: 1,
        coneId: '23039',
        superimpose: 1,
        relic1Id: '122',
        relic2Id: null,
        planarId: '319',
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
        charId: '1403',
        eidolon: 1,
        coneId: '23038',
        superimpose: 1,
        relic1Id: '124',
        relic2Id: null,
        planarId: '319',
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
        charId: '1415',
        eidolon: 2,
        coneId: '23052',
        superimpose: 1,
        relic1Id: '127',
        relic2Id: null,
        planarId: '323',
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
        charId: '1409',
        eidolon: 1,
        coneId: '23042',
        superimpose: 1,
        relic1Id: '125',
        relic2Id: null,
        planarId: '320',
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

  const scales = [...(rule?.scaling || []), ...(rule?.secondaryScaling || [])];
  const isHpScaler = scales.some((s) => /PV/i.test(s));
  const isDefScaler = scales.some((s) => /DEF/i.test(s));
  const isBreak = scales.some((s) => /Quebra/i.test(s));
  const isCritSupport = scales.some((s) => /Dano CRIT/i.test(s));
  const isDps = rule?.role === 'DPS' || rule?.role === 'Dano e suporte';
  const isSupport = rule?.role === 'Suporte' || rule?.role === 'Sustentação';
  const isSlowBuild = char.id === '1404' || char.id === '1407';

  return {
    hp: Math.round(baseHp * (isHpScaler ? 2.45 : 1.35) + 705),
    atk: Math.round(baseAtk * (isDps && !isHpScaler && !isDefScaler ? 1.85 : 1.25) + 352),
    def: Math.round(baseDef * (isDefScaler ? 2.4 : 1.15)),
    spd: isSlowBuild ? baseSpd : Number((baseSpd + (isDps ? 25 : 34)).toFixed(1)),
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
  if (main.some((s) => /PV/i.test(s))) return { key: 'hp', label: 'PV' };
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
  const critMult = 1 + (effCritRate / 100) * (combat.critDmg / 100);
  const toughnessMult = isBroken ? 1.0 : 0.9;
  const trueDmgMult = 1 + combat.trueDmg / 100;

  const effectiveIndex =
    baseStatValue * dmgMult * critMult * defMult * resMult * vulnMult * toughnessMult * trueDmgMult;

  return {
    primaryStat,
    baseStatValue: Math.round(baseStatValue),
    defShredEff: round1(defShredEff),
    defIgnoreEff: round1(defIgnoreEff),
    totalDefPen: round1(totalDefPen),
    defOverflow: combat.defShred + combat.defIgnore > 100.05,
    defMult: round2(defMult),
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
  const lines = [];

  if (rule?.bonus2p) {
    lines.push(
      `2p base: ${Object.entries(rule.bonus2p)
        .map(([k, v]) => `+${v}% ${k.replace('Pct', '').toUpperCase()}`)
        .join(', ')}`
    );
  }
  if (rule?.self2p) {
    lines.push(
      `2p próprio: ${Object.entries(rule.self2p)
        .map(([k, v]) => `+${v}% ${k}`)
        .join(', ')}`
    );
  }
  if (rule?.team2p) {
    lines.push(
      `2p equipe: ${Object.entries(rule.team2p)
        .map(([k, v]) => `+${v}% ${k}`)
        .join(', ')}`
    );
  }
  if (rule?.target2p) {
    lines.push(
      `2p alvo: ${Object.entries(rule.target2p)
        .map(([k, v]) => `+${v}% ${k}`)
        .join(', ')}`
    );
  }
  if (rule?.self4p) {
    lines.push(
      `4p próprio: ${Object.entries(rule.self4p)
        .map(([k, v]) => `+${v}% ${k}`)
        .join(', ')}`
    );
  }
  if (rule?.team4p) {
    lines.push(
      `4p equipe: ${Object.entries(rule.team4p)
        .map(([k, v]) => `+${v}% ${k}`)
        .join(', ')}`
    );
  }
  if (rule?.target4p) {
    lines.push(
      `4p alvo: ${Object.entries(rule.target4p)
        .map(([k, v]) => `+${v}% ${k}`)
        .join(', ')}`
    );
  }

  return {
    name: set?.name || `Conjunto ${setId}`,
    engineNote: rule?.engineNote || (set?.desc?.[0] || 'Sem regra extra no motor.'),
    lines,
    stackKey: rule?.stackKey || null
  };
}

export function evaluateTeam({
  team,
  charsMap,
  conesMap,
  relicsMap,
  charRules,
  coneRules,
  relicRules
}) {
  const carryIndex = Math.min(3, Math.max(0, Number(team.carrySlot) || 0));
  const isDoubleDps = team.teamMode === 'double_dps';
  const enemy = {
    level: Number(team.enemy?.level) || 95,
    res: Number(team.enemy?.res ?? 0),
    broken: Boolean(team.enemy?.broken)
  };

  const slotData = team.slots.map((slot, idx) => {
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

    const baseHp = (char?.stats80?.hp || 0) + (cone?.stats80?.hp || 0);
    const baseAtk = (char?.stats80?.atk || 0) + (cone?.stats80?.atk || 0);
    const baseDef = (char?.stats80?.def || 0) + (cone?.stats80?.def || 0);
    const baseSpd = char?.stats80?.spd || 100;

    return {
      index: idx,
      slot,
      char,
      cone,
      rule,
      isCarry: idx === carryIndex,
      primaryStat: getPrimaryScalingStat(rule),
      base: { hp: baseHp, atk: baseAtk, def: baseDef, spd: baseSpd },
      build,
      solo: createLayerBucket(build),
      combat: createLayerBucket(build),
      soloSources: [],
      buffSources: [],
      statSources: createStatSources(),
      warnings: [],
      critCappedNatural: false
    };
  });

  const activeSlots = slotData.filter((s) => s.char);
  const conflicts = [];
  const buildWarnings = [];
  const synergies = [];
  const cyreneOdes = [];
  const speedNotes = [];

  const applyStatToBucket = (target, bucket, stat, value) => {
    if (!target || !target.char) return;
    if (stat === 'defZero') {
      bucket.def = 0;
      return;
    }
    if (!value) return;
    if (stat === 'atkPct') {
      bucket.atk += Math.round((target.base.atk || target.build.atk * 0.5) * (value / 100));
    } else if (stat === 'atkFlat') {
      bucket.atk += Math.round(value);
    } else if (stat === 'hpPct') {
      bucket.hp += Math.round((target.base.hp || target.build.hp * 0.5) * (value / 100));
    } else if (stat === 'hpTotalPct') {
      bucket.hp += Math.round(bucket.hp * (value / 100));
    } else if (stat === 'hpFlat') {
      bucket.hp += Math.round(value);
    } else if (stat === 'spdPct') {
      bucket.spd = round2(bucket.spd + target.base.spd * (value / 100));
    } else if (stat === 'spdFlat') {
      bucket.spd = round2(bucket.spd + value);
    } else if (stat === 'critRate') {
      bucket.critRate = round1(bucket.critRate + value);
    } else if (stat === 'critDmg') {
      bucket.critDmg = round1(bucket.critDmg + value);
    } else if (stat === 'breakEffect') {
      bucket.breakEffect = round1(bucket.breakEffect + value);
    } else if (stat === 'err') {
      bucket.err = round1(bucket.err + value);
    } else if (stat === 'ehr') {
      bucket.ehr = round1(bucket.ehr + value);
    } else if (stat === 'effRes') {
      bucket.effRes = round1(bucket.effRes + value);
    } else if (stat === 'dmgBonus') {
      bucket.dmgBonus = round1(bucket.dmgBonus + value);
      bucket.elemDmg = round1(bucket.elemDmg + value);
    } else if (['resPen', 'resShred', 'defShred', 'defIgnore', 'vuln', 'trueDmg'].includes(stat)) {
      bucket[stat] = round1(bucket[stat] + value);
    }
  };

  const formatEffectText = (stat, value) => {
    if (stat === 'defZero') return 'DEF mantida em 0';
    const cleanVal = Number(value).toFixed(1).replace('.0', '');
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
      trueDmg: `+${cleanVal}% Dano Verdadeiro`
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
    const line = recordStatSource(target, stat, value, sourceLabel, target.char.displayName, 'próprio');
    target.soloSources.push(line);
  };

  const addTeamBuff = (target, stat, value, sourceLabel, ownerName) => {
    if (!target || !target.char || !value) return;
    applyStatToBucket(target, target.combat, stat, value);
    recordStatSource(
      target,
      stat,
      value,
      sourceLabel,
      ownerName || target.char.displayName,
      ownerName === target.char.displayName ? 'próprio' : 'equipe'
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

  const carrySlotObj = slotData[carryIndex]?.char ? slotData[carryIndex] : activeSlots[0] || null;
  const targetSlotsForSingleBuff = isDoubleDps
    ? activeSlots.filter((s) => s.rule?.role === 'DPS' || s.rule?.role === 'Dano e suporte')
    : carrySlotObj
      ? [carrySlotObj]
      : [];

  // 2. Passivas Próprias (Cones selfEffects, Relíquias 4p self4p, Ornamentos 2p self2p)
  for (const s of activeSlots) {
    if (s.slot.coneId) {
      const cRule = coneRules[String(s.slot.coneId)];
      if (cRule?.selfEffects) {
        const rankIdx = Math.min(4, Math.max(0, (Number(s.slot.superimpose) || 1) - 1));
        cRule.selfEffects.forEach((ef) => {
          const val = ef.values?.[rankIdx] ?? ef.values?.[0] ?? 0;
          addSoloBuff(s, ef.stat, val, `${s.cone?.name || 'Cone'} S${rankIdx + 1}`);
        });
      }
    }

    const is4p = s.slot.relic1Id && (!s.slot.relic2Id || s.slot.relic2Id === s.slot.relic1Id);
    if (is4p) {
      const rRule = relicRules[String(s.slot.relic1Id)];
      const rSet = relicsMap.get(String(s.slot.relic1Id));
      if (rRule?.self4p) {
        const okPoet = String(s.slot.relic1Id) !== '124' || s.build.spd < 95;
        if (okPoet) {
          Object.entries(rRule.self4p).forEach(([stat, val]) => {
            addSoloBuff(s, stat, val, `${rSet?.name || 'Relíquia'} (4p)`);
          });
        } else {
          pushWarning(s, `Poetisa 4p inativa: VEL ${s.build.spd} (precisa < 95 fora de combate)`);
        }
      }
    }

    if (s.slot.planarId) {
      const pRule = relicRules[String(s.slot.planarId)];
      const pSet = relicsMap.get(String(s.slot.planarId));
      if (pRule?.self2p) {
        Object.entries(pRule.self2p).forEach(([stat, val]) => {
          addSoloBuff(s, stat, val, `${pSet?.name || 'Ornamento'} (2p)`);
        });
      }
    }
  }

  // 3. Detector de Conflitos (stackKey)
  const coneStackGroups = new Map();
  const relicStackGroups = new Map();

  for (const s of activeSlots) {
    if (s.slot.coneId) {
      const cRule = coneRules[String(s.slot.coneId)];
      if (cRule?.stackKey) {
        if (!coneStackGroups.has(cRule.stackKey)) coneStackGroups.set(cRule.stackKey, []);
        coneStackGroups.get(cRule.stackKey).push({
          slotObj: s,
          rule: cRule,
          rank: Math.min(5, Math.max(1, Number(s.slot.superimpose) || 1))
        });
      }
    }

    const is4p = s.slot.relic1Id && (!s.slot.relic2Id || s.slot.relic2Id === s.slot.relic1Id);
    if (is4p) {
      const rRule = relicRules[String(s.slot.relic1Id)];
      if (rRule?.stackKey) {
        if (!relicStackGroups.has(rRule.stackKey)) relicStackGroups.set(rRule.stackKey, []);
        relicStackGroups.get(rRule.stackKey).push({ slotObj: s, rule: rRule });
      }
    }

    if (s.slot.planarId) {
      const pRule = relicRules[String(s.slot.planarId)];
      if (pRule?.stackKey) {
        if (!relicStackGroups.has(pRule.stackKey)) relicStackGroups.set(pRule.stackKey, []);
        relicStackGroups.get(pRule.stackKey).push({ slotObj: s, rule: pRule });
      }
    }
  }

  const winningConeSlots = new Set();
  for (const [key, entries] of coneStackGroups.entries()) {
    entries.sort((a, b) => b.rank - a.rank);
    const winner = entries[0];
    winningConeSlots.add(`${winner.slotObj.index}_${key}`);

    if (entries.length > 1) {
      const names = entries.map((e) => `${e.slotObj.char.displayName} (S${e.rank})`).join(' e ');
      conflicts.push({
        type: 'cone',
        label: winner.rule.nonStackLabel || 'Cone duplicado',
        message: `Cone não acumulável: ${winner.rule.nonStackLabel || winner.slotObj.cone?.name} equipado em ${names}. Aplicado apenas ${winner.slotObj.char.displayName} (S${winner.rank}).`
      });
    }
  }

  const winningRelicSlots = new Set();
  for (const [key, entries] of relicStackGroups.entries()) {
    const winner = entries[0];
    winningRelicSlots.add(`${winner.slotObj.index}_${key}`);

    if (entries.length > 1) {
      const names = entries.map((e) => e.slotObj.char.displayName).join(' e ');
      conflicts.push({
        type: 'relic',
        label: winner.rule.nonStackLabel || 'Conjunto duplicado',
        message: `Conjunto não acumulável: ${winner.rule.nonStackLabel} equipado em ${names}. Bônus de equipe contado apenas 1x.`
      });
    }
  }

  // 4. Efeitos de Cones de Equipe/Alvo (com nome do portador)
  for (const s of activeSlots) {
    if (!s.slot.coneId) continue;
    const cRule = coneRules[String(s.slot.coneId)];
    if (!cRule) continue;

    const rankIdx = Math.min(4, Math.max(0, (Number(s.slot.superimpose) || 1) - 1));
    const canApply = !cRule.stackKey || winningConeSlots.has(`${s.index}_${cRule.stackKey}`);
    const label = `${s.cone?.name || 'Cone'} S${rankIdx + 1}`;

    if (canApply && Array.isArray(cRule.teamEffects)) {
      cRule.teamEffects.forEach((ef) => {
        const val = ef.values?.[rankIdx] ?? ef.values?.[0] ?? 0;
        applyToTeam(ef.stat, val, label, s.char.displayName);
      });
    }

    if (Array.isArray(cRule.targetEffects)) {
      cRule.targetEffects.forEach((ef) => {
        const val = ef.values?.[rankIdx] ?? ef.values?.[0] ?? 0;
        targetSlotsForSingleBuff.forEach((t) => addTeamBuff(t, ef.stat, val, label, s.char.displayName));
      });
    }
  }

  // 5. Efeitos de Relíquias 4p / Ornamentos 2p (com nome do portador)
  for (const s of activeSlots) {
    const is4p = s.slot.relic1Id && (!s.slot.relic2Id || s.slot.relic2Id === s.slot.relic1Id);
    if (is4p) {
      const rRule = relicRules[String(s.slot.relic1Id)];
      const rSet = relicsMap.get(String(s.slot.relic1Id));
      if (rRule) {
        const canApply = !rRule.stackKey || winningRelicSlots.has(`${s.index}_${rRule.stackKey}`);
        if (canApply && rRule.team4p) {
          Object.entries(rRule.team4p).forEach(([stat, val]) => {
            applyToTeam(stat, val, `${rSet?.name || '4p'} (4p)`, s.char.displayName);
          });
        }
        if (rRule.target4p) {
          Object.entries(rRule.target4p).forEach(([stat, val]) => {
            targetSlotsForSingleBuff.forEach((t) =>
              addTeamBuff(t, stat, val, `${rSet?.name || '4p'} (4p)`, s.char.displayName)
            );
          });
        }
      }
    }

    if (s.slot.planarId) {
      const pRule = relicRules[String(s.slot.planarId)];
      const pSet = relicsMap.get(String(s.slot.planarId));
      if (pRule) {
        const canApply = !pRule.stackKey || winningRelicSlots.has(`${s.index}_${pRule.stackKey}`);
        if (canApply && pRule.team2p) {
          Object.entries(pRule.team2p).forEach(([stat, val]) => {
            applyToTeam(stat, val, `${pSet?.name || 'Ornamento'} (2p)`, s.char.displayName);
          });
        }
        if (pRule.target2p && s.index !== 0 && slotData[0]?.char) {
          Object.entries(pRule.target2p).forEach(([stat, val]) => {
            addTeamBuff(slotData[0], stat, val, `${pSet?.name || 'Lushaka'} (Slot 1)`, s.char.displayName);
          });
        }
      }
    }
  }

  // 6. Repasses Dinâmicos de Personagens
  const teamIds = new Set(activeSlots.map((s) => s.char.id));
  const eruditionCount = activeSlots.filter((s) => s.char.path === 'Mage').length;
  const nihilityCount = activeSlots.filter((s) => s.char.path === 'Warlock').length;
  const elationCount = activeSlots.filter((s) => s.char.path === 'Elation').length;
  const chrysosSlots = activeSlots.filter((s) => s.rule?.group === 'chrysos');
  const hasCyrene = teamIds.has('1415');

  for (const s of activeSlots) {
    const id = s.char.id;
    const e = Number(s.slot.eidolon) || 0;
    const name = s.char.displayName;

    if (id === '1409') {
      addSoloBuff(s, 'critRate', 100, 'Rastro (100% garantido)');
      if (s.combat.spd > 200) addSoloBuff(s, 'hpPct', 20, '200+ VEL');
      applyToTeam('hpPct', 30, 'Suprema', name);
      applyToTeam('hpFlat', 600, 'Suprema', name);
      if (e >= 1) applyToTeam('hpPct', 50, 'E1', name);
    }

    if (id === '1415') {
      addSoloBuff(s, 'critRate', 50, 'Suprema');
      addSoloBuff(s, 'hpPct', 24, 'Demiurgo');
      applyToTeam('dmgBonus', 20, 'Talento', name);
      if (s.combat.spd >= 180) {
        applyToTeam('dmgBonus', 20, '180+ VEL', name);
        const excessSpd = Math.min(60, Math.floor(s.combat.spd - 180));
        if (excessSpd > 0) {
          addSoloBuff(s, 'resPen', excessSpd * 2, `180+ VEL (+${excessSpd} VEL)`);
        }
      }
      applyToTeam('trueDmg', 24, 'Zona', name);
      if (e >= 2) {
        const odeTargets = Math.min(4, Math.max(1, chrysosSlots.length));
        applyToTeam('trueDmg', odeTargets * 6, `E2 (${odeTargets} Odes)`, name);
      }
    }

    if (id === '1403') {
      addSoloBuff(s, 'dmgBonus', 216, 'Rastro (3× Ataque Extra)');
      applyToTeam('resPen', 24, 'Perícia', name);
      applyToTeam('vuln', 30, 'Suprema', name);
      if (e >= 1) applyToTeam('trueDmg', 24, 'E1', name);
      if (hasCyrene) addTeamBuff(s, 'defIgnore', 12, 'Ode à Passagem', 'Cyrene');
    }

    if (id === '1313') {
      const sharedCd = s.build.critDmg * 0.3 + 12;
      targetSlotsForSingleBuff.forEach((t) => {
        if (t === s) return;
        addTeamBuff(t, 'critDmg', sharedCd, 'Beatificado', name);
        addTeamBuff(t, 'critRate', 20, 'Perícia', name);
        addTeamBuff(t, 'dmgBonus', 30, 'Perícia', name);
        if (e >= 1) addTeamBuff(t, 'defIgnore', 16, 'E1', name);
      });
    }

    if (id === '1306') {
      const sharedCd = s.build.critDmg * 0.24 + 45;
      targetSlotsForSingleBuff.forEach((t) => addTeamBuff(t, 'critDmg', sharedCd, 'Perícia', name));
      applyToTeam('atkPct', 15, 'Talento', name);
      applyToTeam('dmgBonus', 18, 'Aura', name);
    }

    if (id === '1101') {
      const sharedCd = s.build.critDmg * 0.16 + 20;
      applyToTeam('critDmg', sharedCd, 'Suprema', name);
      applyToTeam('atkPct', 55, 'Técnica', name);
      targetSlotsForSingleBuff.forEach((t) => {
        if (t !== s) addTeamBuff(t, 'dmgBonus', 66, 'Perícia', name);
      });
    }

    if (id === '1309') {
      const sharedAtk = s.build.atk * 0.228 + 200;
      applyToTeam('atkFlat', sharedAtk, 'Concerto', name);
      applyToTeam('dmgBonus', 50, 'Concerto', name);
      if (e >= 1) applyToTeam('resPen', 24, 'E1', name);
    }

    if (id === '1303') {
      activeSlots.forEach((t) => {
        if (t !== s) addTeamBuff(t, 'spdPct', 10, 'Melodia', name);
      });
      applyToTeam('resPen', 25, 'Perícia', name);
      applyToTeam('breakEffect', 20, 'Talento', name);
      const dmg = Math.min(36, Math.max(0, Math.floor((s.build.breakEffect - 120) / 10) * 6));
      if (dmg > 0) applyToTeam('dmgBonus', dmg, 'Rastro', name);
      if (e >= 1) applyToTeam('defIgnore', 20, 'E1', name);
    }

    if (id === '1412') {
      targetSlotsForSingleBuff.forEach((t) => {
        if (t === s) return;
        addTeamBuff(t, 'atkFlat', s.build.atk * 0.24, 'Mérito Militar', name);
        addTeamBuff(t, 'spdFlat', 20, 'Mérito Militar', name);
      });
      addSoloBuff(s, 'spdFlat', 20, 'Mérito Militar');
    }

    if (id === '8008') {
      const sharedCd = s.build.critDmg * 0.12 + 24;
      applyToTeam('critDmg', sharedCd, 'Mem', 'Desbravadora');
      targetSlotsForSingleBuff.forEach((t) => {
        if (t === s) return;
        addTeamBuff(t, 'trueDmg', 30, 'Suporte da Mem', 'Desbravadora');
        if (e >= 1) addTeamBuff(t, 'critRate', 10, 'E1', 'Desbravadora');
      });
    }

    if (id === '8006') {
      applyToTeam('breakEffect', 30, 'Suprema', 'Desbravadora');
      if (e >= 4) {
        activeSlots.forEach((t) => {
          if (t !== s) addTeamBuff(t, 'breakEffect', s.build.breakEffect * 0.15, 'E4', 'Desbravadora');
        });
      }
    }

    if (id === '1406') applyToTeam('vuln', 40, 'Aura', name);
    if (id === '1321') {
      applyToTeam('breakEffect', s.build.breakEffect * 0.24 + 50, 'Zona', name);
      applyToTeam('defShred', 18, 'Zona', name);
    }
    if (id === '1208') {
      applyToTeam('critRate', 12, 'Matriz', name);
      applyToTeam('hpFlat', s.build.hp * 0.06, 'Matriz', name);
    }
    if (id === '1106') applyToTeam('defShred', 40, 'Suprema', name);
    if (id === '1006') applyToTeam('defShred', 45, 'Suprema', name);
    if (id === '1218') applyToTeam('vuln', 35, 'Suprema', name);

    if (id === '1507') {
      applyToTeam('defShred', 30, 'Suprema', name);
      applyToTeam('vuln', 50, 'Suprema', name);
      applyToTeam('dmgBonus', 50, 'Zona', name);
    }

    if (id === '1510') {
      applyToTeam('vuln', 24, 'Canção', name);
      applyToTeam('dmgBonus', 30, 'Canção', name);
    }

    if (id === '1407') applyToTeam('resShred', 20, 'Campo', name);

    if (id === '1308') {
      addSoloBuff(s, 'resPen', 20, 'Suprema');
      addSoloBuff(s, 'dmgBonus', 90, 'Rastro');
      const otherNihility = nihilityCount - 1;
      const needed = e >= 2 ? 1 : 2;
      if (otherNihility < needed) {
        pushWarning(s, `Precisa de ${needed} aliado(s) de Inexistência (atual: ${otherNihility})`);
      }
    }

    if (id === '1405') {
      if (eruditionCount === 1) addSoloBuff(s, 'critDmg', 140, '1 Erudição');
      else if (eruditionCount >= 2) applyToTeam('dmgBonus', 50, '2+ Erudição', name);
      addSoloBuff(s, 'defIgnore', 28, 'Fraquezas');
    }

    if (id === '1401' && eruditionCount >= 2) {
      applyToTeam('critDmg', 80, '2+ Erudição', name);
    }
  }

  for (const s of activeSlots) {
    const id = s.char.id;
    const e = Number(s.slot.eidolon) || 0;

    if (id === '1404') {
      const soloCr = Math.min(48, Math.max(0, Math.floor((s.build.hp - 4000) / 100) * 1.2));
      if (soloCr > 0) addSoloBuff(s, 'critRate', soloCr, 'PV → Chance de CRIT');
      addSoloBuff(s, 'hpTotalPct', 50, 'Vingança');
      addSoloBuff(s, 'defZero', 1, 'Vingança');
      if (e >= 2) addSoloBuff(s, 'defIgnore', 15, 'E2');
      if (hasCyrene) addTeamBuff(s, 'critDmg', 200, 'Ode ao Conflito (Deicida)', 'Cyrene');
    }
  }

  const tribbieSlot = activeSlots.find((s) => s.char.id === '1403');
  if (tribbieSlot) {
    const sumAlliesHp = activeSlots.reduce((acc, s) => acc + s.combat.hp, 0);
    const bonusHp = Math.round(sumAlliesHp * 0.09);
    if (bonusHp > 0) addTeamBuff(tribbieSlot, 'hpFlat', bonusHp, 'Zona (+9% PV Time)', 'Tribbie');
  }

  for (const s of activeSlots) {
    s.soloLayers = computeEffectiveLayers(s.solo, s.primaryStat, enemy);
    s.layers = computeEffectiveLayers(s.combat, s.primaryStat, enemy);

    if (s.char.id === '1409') {
      // Hyacine tem 5% base + 100% do Rastro = 105% inevitáveis; só há desperdício real se passar de 105%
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
    const otherHeirs = chrysosSlots.filter((s) => s.char.id !== '1415');
    otherHeirs.forEach((h) => {
      const ode = CYRENE_ODES_SUMMARY[h.char.id];
      if (ode) cyreneOdes.push({ char: h.char, title: ode.title, effect: ode.effect });
    });
  }

  if (teamIds.has('1014') && teamIds.has('1509')) {
    synergies.push({
      badge: 'Fate • Dupla',
      color: '#f87171',
      title: 'Saber + Gilgamesh',
      text: 'Ataque Extra conjunto liberado após 8 ataques somados da dupla; Gilgamesh abastece Energia e dobra o multiplicador final da Suprema da Saber.'
    });
  }

  if (teamIds.has('1015') && teamIds.has('1508')) {
    synergies.push({
      badge: 'Fate • Dupla',
      color: '#f87171',
      title: 'Archer + Rin Tohsaka',
      text: 'Rin compartilha seus bônus pessoais com Archer e ativa o Ataque Extra conjunto ao final da sequência de disparos da Perícia.'
    });
  }

  if (elationCount >= 2 || teamIds.has('1511')) {
    const hasPearl = teamIds.has('1503');
    synergies.push({
      badge: `Euforia (${elationCount}/4)`,
      color: '#eb73cf',
      title: teamIds.has('1511') ? 'Núcleo de Euforia • Aeon ★ Aha' : 'Núcleo de Euforia',
      text: hasPearl && elationCount < 4
        ? `Equipe com ${elationCount} unidade(s) da Euforia. Atenção: Pearl precisa de 4 personagens da Euforia para liberar o turno extra completo.`
        : `Equipe com ${elationCount} unidade(s) da Euforia gerando pontos de Piada e acelerando o Instante Aha.`
    });
  }

  if (teamIds.has('1005') && (teamIds.has('1307') || teamIds.has('1410'))) {
    synergies.push({
      badge: 'DoT',
      color: '#c86be5',
      title: 'Núcleo de Detonação de DoT',
      text: 'Kafka detona os efeitos contínuos ativos e concede +100% de ATQ a cada aliado com 75%+ de Taxa de Acerto de Efeito.'
    });
  }

  if (teamIds.has('1321') || teamIds.has('1225') || teamIds.has('8006')) {
    synergies.push({
      badge: 'Superquebra',
      color: '#de506b',
      title: 'Motor de Superquebra Ativo',
      text: teamIds.has('1321')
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
      (s) => s !== carrySlotObj && (s.char.id === '1313' || s.char.id === '1101')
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

  return {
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
