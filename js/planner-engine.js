// Motor matemático v2.1 do Planejador (Bancada de Times)
// Separa Ficha / Combate Solo / Combate com Time, calcula Camadas Multiplicativas (Inimigo Nv. 80-98),
// teto de 100% DEF (Redução + Ignorar separados), PEN/Redução de RES, AV com decimais e avanços de ação.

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

export function createEmptySlot() {
  return {
    charId: null,
    eidolon: 0,
    coneId: null,
    superimpose: 1,
    relic1Id: null,
    relic2Id: null,
    planarId: null,
    advancePreset: 'none',
    stats: {
      hp: null,
      atk: null,
      def: null,
      spd: null,
      critRate: null,
      critDmg: null,
      breakEffect: null
    }
  };
}

export function createDefaultTeam(name = 'Time 1') {
  return {
    id: `team_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    carrySlot: 0,
    enemy: {
      level: 95,
      res: 0,
      broken: false
    },
    slots: [createEmptySlot(), createEmptySlot(), createEmptySlot(), createEmptySlot()]
  };
}

// Preset real da conta (Drive): Mydei E1S1 + Tribbie E1S1 + Cyrene E2S1 + Hyacine E1S1
export function createMydeiRealTeam() {
  return {
    id: `team_mydei_real_${Date.now()}`,
    name: 'Mydei • Conta Real',
    carrySlot: 0,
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
        advancePreset: 'none',
        stats: {
          hp: 9390,
          atk: 1473,
          def: 686,
          spd: 100,
          critRate: 54.4,
          critDmg: 202.6,
          breakEffect: 23.9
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
        advancePreset: 'none',
        stats: {
          hp: 6479,
          atk: 1726,
          def: 1230,
          spd: 90,
          critRate: 67.2,
          critDmg: 187.4,
          breakEffect: 0
        }
      },
      {
        charId: '1415',
        eidolon: 2,
        coneId: '23052',
        superimpose: 1,
        relic1Id: '127',
        relic2Id: null,
        planarId: '324',
        advancePreset: 'none',
        stats: {
          hp: 6794,
          atk: 1422,
          def: 1349,
          spd: 174.11,
          critRate: 41.7,
          critDmg: 170.8,
          breakEffect: 0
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
        advancePreset: 'none',
        stats: {
          hp: 4824,
          atk: 1355,
          def: 1591,
          spd: 211.13,
          critRate: 5,
          critDmg: 60,
          breakEffect: 0
        }
      }
    ]
  };
}

export function estimateDefaultBuildStats(char, cone, rule) {
  if (!char) {
    return { hp: 0, atk: 0, def: 0, spd: 0, critRate: 5, critDmg: 50, breakEffect: 0 };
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
  const isSlowBuild = char.id === '1404' || char.id === '1407';

  return {
    hp: Math.round(baseHp * (isHpScaler ? 2.45 : 1.35) + 705),
    atk: Math.round(baseAtk * (isDps && !isHpScaler && !isDefScaler ? 1.85 : 1.25) + 352),
    def: Math.round(baseDef * (isDefScaler ? 2.4 : 1.15)),
    spd: isSlowBuild ? baseSpd : Number((baseSpd + (isDps ? 25 : 34)).toFixed(1)),
    critRate: isDps && !isBreak ? 70 : 15,
    critDmg: isCritSupport ? 210 : isDps && !isBreak ? 160 : 60,
    breakEffect: isBreak ? 200 : 15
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
    dmgBonus: 0,
    resPen: 0,
    resShred: 0,
    defShred: 0,
    defIgnore: 0,
    vuln: 0,
    trueDmg: 0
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
  const totalDefPen = Math.min(100, combat.defShred + combat.defIgnore);
  const defMult =
    (attackerLv + 20) / ((enemyLv + 20) * (1 - totalDefPen / 100) + (attackerLv + 20));

  const totalResPen = combat.resPen + combat.resShred;
  const resMult = Math.min(2.0, Math.max(0.1, 1 - (enemyRes - totalResPen) / 100));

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
    totalDefPen: round1(totalDefPen),
    defOverflow: combat.defShred + combat.defIgnore > 100.05,
    defMult: round2(defMult),
    totalResPen: round1(totalResPen),
    resMult: round2(resMult),
    dmgMult: round2(dmgMult),
    vulnMult: round2(vulnMult),
    effCritRate: round1(effCritRate),
    critMult: round2(critMult),
    toughnessMult,
    trueDmgMult: round2(trueDmgMult),
    effectiveIndex: Math.round(effectiveIndex)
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
  const enemy = {
    level: Number(team.enemy?.level) || 95,
    res: Number(team.enemy?.res ?? 0),
    broken: Boolean(team.enemy?.broken)
  };

  // 1. Prepara base (Ficha) e buckets de Combate Solo e Combate com Time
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
      breakEffect: slot.stats?.breakEffect ?? defaults.breakEffect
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
      warnings: []
    };
  });

  const activeSlots = slotData.filter((s) => s.char);
  const conflicts = [];
  const synergies = [];
  const cyreneOdes = [];
  const speedNotes = [];

  const applyStatToBucket = (target, bucket, stat, value) => {
    if (!target || !target.char || !value) return;
    if (stat === 'atkPct') {
      bucket.atk += Math.round((target.base.atk || target.build.atk * 0.5) * (value / 100));
    } else if (stat === 'atkFlat') {
      bucket.atk += Math.round(value);
    } else if (stat === 'hpPct') {
      bucket.hp += Math.round((target.base.hp || target.build.hp * 0.5) * (value / 100));
    } else if (stat === 'hpTotalPct') {
      // Para buffs que multiplicam o PV atual/ficha (ex.: Vingança do Mydei +50% PV Máx.)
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
    } else if (['dmgBonus', 'resPen', 'resShred', 'defShred', 'defIgnore', 'vuln', 'trueDmg'].includes(stat)) {
      bucket[stat] = round1(bucket[stat] + value);
    }
  };

  const formatSourceLine = (sourceLabel, stat, value) => {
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
      dmgBonus: `+${cleanVal}% Dano`,
      resPen: `+${cleanVal}% PEN de RES`,
      resShred: `-${cleanVal}% RES`,
      defShred: `-${cleanVal}% Red. DEF`,
      defIgnore: `+${cleanVal}% Ignorar DEF`,
      vuln: `+${cleanVal}% Vulnerabilidade`,
      trueDmg: `+${cleanVal}% Dano Verdadeiro`
    };
    return `${sourceLabel}: ${map[stat] || value}`;
  };

  const addSoloBuff = (target, stat, value, sourceLabel) => {
    if (!target || !target.char || !value) return;
    applyStatToBucket(target, target.solo, stat, value);
    applyStatToBucket(target, target.combat, stat, value);
    const line = formatSourceLine(sourceLabel, stat, value);
    target.soloSources.push(line);
    target.buffSources.push(line);
  };

  const addTeamBuff = (target, stat, value, sourceLabel) => {
    if (!target || !target.char || !value) return;
    applyStatToBucket(target, target.combat, stat, value);
    target.buffSources.push(formatSourceLine(sourceLabel, stat, value));
  };

  const applyToTeam = (stat, value, sourceLabel) => {
    activeSlots.forEach((t) => addTeamBuff(t, stat, value, sourceLabel));
  };

  const carrySlotObj = slotData[carryIndex]?.char ? slotData[carryIndex] : activeSlots[0] || null;

  // 2. Passivas Próprias de Relíquias 4p / Ornamentos 2p / Cones (Combate Solo)
  for (const s of activeSlots) {
    // Cone próprio (ex.: Mydei S1 +60% Dano)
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
          s.warnings.push(`Poetisa 4p inativa: VEL ${s.build.spd} (precisa < 95 fora de combate)`);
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

  // 3. Detector de Conflitos de Cones, Relíquias 4p e Ornamentos 2p (stackKey)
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
      entries.forEach((e, idx) => {
        e.slotObj.warnings.push(
          idx === 0
            ? `Conflito de Cone: prevalece S${e.rank}`
            : `Cone anulado por duplicidade (${winner.slotObj.char.displayName})`
        );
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
      entries.forEach((e, idx) => {
        e.slotObj.warnings.push(idx === 0 ? 'Conflito de conjunto (1x aplicado)' : 'Conjunto duplicado (anulado)');
      });
    }
  }

  // 4. Efeitos de Cones de Equipe/Alvo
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
        applyToTeam(ef.stat, val, label);
      });
    }

    if (Array.isArray(cRule.targetEffects) && carrySlotObj) {
      cRule.targetEffects.forEach((ef) => {
        const val = ef.values?.[rankIdx] ?? ef.values?.[0] ?? 0;
        addTeamBuff(carrySlotObj, ef.stat, val, label);
      });
    }
  }

  // 5. Efeitos de Relíquias 4p / Ornamentos 2p de Equipe/Alvo (inclui Amphoreus +8% VEL antes de checar Cyrene 180+)
  for (const s of activeSlots) {
    const is4p = s.slot.relic1Id && (!s.slot.relic2Id || s.slot.relic2Id === s.slot.relic1Id);
    if (is4p) {
      const rRule = relicRules[String(s.slot.relic1Id)];
      const rSet = relicsMap.get(String(s.slot.relic1Id));
      if (rRule) {
        const canApply = !rRule.stackKey || winningRelicSlots.has(`${s.index}_${rRule.stackKey}`);
        if (canApply && rRule.team4p) {
          Object.entries(rRule.team4p).forEach(([stat, val]) => {
            applyToTeam(stat, val, `${rSet?.name || '4p'} (4p)`);
          });
        }
        if (rRule.target4p && carrySlotObj) {
          Object.entries(rRule.target4p).forEach(([stat, val]) => {
            addTeamBuff(carrySlotObj, stat, val, `${rSet?.name || '4p'} (4p)`);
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
            applyToTeam(stat, val, `${pSet?.name || 'Ornamento'}`);
          });
        }
        if (pRule.target2p && s.index !== 0 && slotData[0]?.char) {
          Object.entries(pRule.target2p).forEach(([stat, val]) => {
            addTeamBuff(slotData[0], stat, val, `${pSet?.name || 'Lushaka'} (Slot 1)`);
          });
        }
      }
    }
  }

  // 6. Repasses Dinâmicos de Personagens + Passivas Solo
  const teamIds = new Set(activeSlots.map((s) => s.char.id));
  const eruditionCount = activeSlots.filter((s) => s.char.path === 'Mage').length;
  const nihilityCount = activeSlots.filter((s) => s.char.path === 'Warlock').length;
  const elationCount = activeSlots.filter((s) => s.char.path === 'Elation').length;
  const chrysosSlots = activeSlots.filter((s) => s.rule?.group === 'chrysos');
  const hasCyrene = teamIds.has('1415');

  // Passo 6A: Buffs de Equipe (Hyacine PV, Cyrene, Tribbie, Suportes) antes de cálculos dependentes de PV/VEL
  for (const s of activeSlots) {
    const id = s.char.id;
    const e = Number(s.slot.eidolon) || 0;
    const name = s.char.displayName;

    // Hyacine (1409)
    if (id === '1409') {
      addSoloBuff(s, 'critRate', 100, `${name} Rastro`);
      if (s.combat.spd > 200) {
        addSoloBuff(s, 'hpPct', 20, `${name} 200+ VEL`);
      }
      applyToTeam('hpPct', 30, `${name} Suprema`);
      applyToTeam('hpFlat', 600, `${name} Suprema`);
      if (e >= 1) {
        applyToTeam('hpPct', 50, `${name} E1`);
      }
    }

    // Cyrene (1415)
    if (id === '1415') {
      addSoloBuff(s, 'critRate', 50, `${name} Suprema`);
      addSoloBuff(s, 'hpPct', 24, `${name} Demiurgo`);
      applyToTeam('dmgBonus', 20, `${name} Talento`);
      if (s.combat.spd >= 180) {
        applyToTeam('dmgBonus', 20, `${name} 180+ VEL`);
      }
      applyToTeam('trueDmg', 24, `${name} Zona`);
      if (e >= 2) {
        // E2: +6% Dano Verdadeiro por aliado diferente que recebeu Ode (máx. +24%)
        const odeTargets = Math.min(4, Math.max(1, chrysosSlots.length));
        applyToTeam('trueDmg', odeTargets * 6, `${name} E2 (${odeTargets} Odes)`);
      }
    }

    // Tribbie (1403)
    if (id === '1403') {
      applyToTeam('resPen', 24, `${name} Perícia`);
      applyToTeam('vuln', 30, `${name} Suprema`);
      if (e >= 1) applyToTeam('trueDmg', 24, `${name} E1`);
      if (hasCyrene) {
        addTeamBuff(s, 'defIgnore', 12, 'Ode à Passagem (Cyrene)');
      }
    }

    // Sunday (1313)
    if (id === '1313' && carrySlotObj && carrySlotObj !== s) {
      const sharedCd = s.build.critDmg * 0.3 + 12;
      addTeamBuff(carrySlotObj, 'critDmg', sharedCd, name);
      addTeamBuff(carrySlotObj, 'critRate', 20, name);
      addTeamBuff(carrySlotObj, 'dmgBonus', 30, name);
      if (e >= 1) addTeamBuff(carrySlotObj, 'defIgnore', 16, `${name} E1`);
    }

    // Sparkle (1306)
    if (id === '1306' && carrySlotObj) {
      const sharedCd = s.build.critDmg * 0.24 + 45;
      addTeamBuff(carrySlotObj, 'critDmg', sharedCd, name);
      applyToTeam('atkPct', 15, name);
      applyToTeam('dmgBonus', 18, name);
    }

    // Bronya (1101)
    if (id === '1101') {
      const sharedCd = s.build.critDmg * 0.16 + 20;
      applyToTeam('critDmg', sharedCd, name);
      applyToTeam('atkPct', 55, name);
      if (carrySlotObj && carrySlotObj !== s) addTeamBuff(carrySlotObj, 'dmgBonus', 66, `${name} Perícia`);
    }

    // Robin (1309)
    if (id === '1309') {
      const sharedAtk = s.build.atk * 0.228 + 200;
      applyToTeam('atkFlat', sharedAtk, `${name} Concerto`);
      applyToTeam('dmgBonus', 50, name);
      if (e >= 1) applyToTeam('resPen', 24, `${name} E1`);
    }

    // Ruan Mei (1303)
    if (id === '1303') {
      activeSlots.forEach((t) => {
        if (t !== s) addTeamBuff(t, 'spdPct', 10, name);
      });
      applyToTeam('resPen', 25, name);
      applyToTeam('breakEffect', 20, name);
      const dmg = Math.min(36, Math.max(0, Math.floor((s.build.breakEffect - 120) / 10) * 6));
      if (dmg > 0) applyToTeam('dmgBonus', dmg, name);
      if (e >= 1) applyToTeam('defIgnore', 20, `${name} E1`);
    }

    // Cerydra (1412)
    if (id === '1412' && carrySlotObj && carrySlotObj !== s) {
      addTeamBuff(carrySlotObj, 'atkFlat', s.build.atk * 0.24, name);
      addTeamBuff(carrySlotObj, 'spdFlat', 20, name);
      addSoloBuff(s, 'spdFlat', 20, name);
    }

    // Desbravadora (Recordação - 8008)
    if (id === '8008') {
      const sharedCd = s.build.critDmg * 0.12 + 24;
      applyToTeam('critDmg', sharedCd, 'Mem');
      if (carrySlotObj && carrySlotObj !== s) {
        addTeamBuff(carrySlotObj, 'trueDmg', 30, 'Mem');
        if (e >= 1) addTeamBuff(carrySlotObj, 'critRate', 10, 'Desbravadora (Recordação) E1');
      }
    }

    // Desbravadora (Harmonia - 8006)
    if (id === '8006') {
      applyToTeam('breakEffect', 30, 'Desbravadora (Harmonia)');
      if (e >= 4) {
        activeSlots.forEach((t) => {
          if (t !== s) addTeamBuff(t, 'breakEffect', s.build.breakEffect * 0.15, 'Desbravadora (Harmonia) E4');
        });
      }
    }

    // Cipher (1406)
    if (id === '1406') {
      applyToTeam('vuln', 40, `${name} Aura`);
    }

    // A Dália (1321)
    if (id === '1321') {
      applyToTeam('breakEffect', s.build.breakEffect * 0.24 + 50, name);
      applyToTeam('defShred', 18, name);
    }

    // Fu Xuan (1208)
    if (id === '1208') {
      applyToTeam('critRate', 12, `${name} Matriz`);
      applyToTeam('hpFlat', s.build.hp * 0.06, `${name} Matriz`);
    }

    // Pela (1106) / Loba Prateada (1006) / Jiaoqiu (1218)
    if (id === '1106') applyToTeam('defShred', 40, `${name} Suprema`);
    if (id === '1006') applyToTeam('defShred', 45, `${name} Suprema`);
    if (id === '1218') applyToTeam('vuln', 35, `${name} Assado`);

    // Mortenax Blade (1507)
    if (id === '1507') {
      applyToTeam('defShred', 30, `${name} Suprema`);
      applyToTeam('vuln', 50, `${name} Suprema`);
    }

    // Castorice (1407)
    if (id === '1407') {
      applyToTeam('resShred', 20, `${name} Campo`);
    }

    // Acheron (1308)
    if (id === '1308') {
      addSoloBuff(s, 'resPen', 20, `${name} Suprema`);
      addSoloBuff(s, 'dmgBonus', 90, `${name} Rastro`);
      const otherNihility = nihilityCount - 1;
      const needed = e >= 2 ? 1 : 2;
      if (otherNihility < needed) {
        s.warnings.push(`Acheron precisa de ${needed} aliado(s) de Inexistência (atual: ${otherNihility})`);
      }
    }

    // Anaxa (1405)
    if (id === '1405') {
      if (eruditionCount === 1) {
        addSoloBuff(s, 'critDmg', 140, 'Anaxa (1 Erudição)');
      } else if (eruditionCount >= 2) {
        applyToTeam('dmgBonus', 50, 'Anaxa (2+ Erudição)');
      }
      addSoloBuff(s, 'defIgnore', 28, 'Anaxa (Fraquezas)');
    }

    // A Herta (1401)
    if (id === '1401' && eruditionCount >= 2) {
      applyToTeam('critDmg', 80, 'A Herta (2+ Erudição)');
    }
  }

  // Passo 6B: Cálculos dependentes do PV total em combate (Mydei Vingança + Tribbie Zona)
  for (const s of activeSlots) {
    const id = s.char.id;
    const e = Number(s.slot.eidolon) || 0;
    const name = s.char.displayName;

    // Mydei (1404) — Vingança (+50% PV Máximo total) + PV → Chance de CRIT (+48% em 8.000 PV) + Ode ao Conflito
    if (id === '1404') {
      // Conversão de entrada (baseada no PV antes de Vingança)
      const soloCr = Math.min(48, Math.max(0, Math.floor((s.build.hp - 4000) / 100) * 1.2));
      if (soloCr > 0) addSoloBuff(s, 'critRate', soloCr, 'Mydei (PV → Chance de CRIT)');

      // Estado Vingança: +50% PV Máximo em combate
      addSoloBuff(s, 'hpTotalPct', 50, 'Mydei (Vingança)');

      if (e >= 2) addSoloBuff(s, 'defIgnore', 15, `${name} E2`);
      if (hasCyrene) {
        addTeamBuff(s, 'critDmg', 200, 'Ode ao Conflito (Deicida)');
      }
    }
  }

  // Tribbie (1403) — Zona: ganha +9% da soma dos PV Máximos dos aliados em combate
  const tribbieSlot = activeSlots.find((s) => s.char.id === '1403');
  if (tribbieSlot) {
    const sumAlliesHp = activeSlots.reduce((acc, s) => acc + s.combat.hp, 0);
    const bonusHp = Math.round(sumAlliesHp * 0.09);
    if (bonusHp > 0) addTeamBuff(tribbieSlot, 'hpFlat', bonusHp, 'Tribbie (Zona +9% PV Time)');
  }

  // 7. Calcula camadas efetivas para cada slot + alertas de overcap
  for (const s of activeSlots) {
    s.soloLayers = computeEffectiveLayers(s.solo, s.primaryStat, enemy);
    s.layers = computeEffectiveLayers(s.combat, s.primaryStat, enemy);

    if (s.combat.critRate > 100.5 && s.char.id !== '1409') {
      s.warnings.push(`Chance de CRIT em ${s.combat.critRate.toFixed(1)}% (+${(s.combat.critRate - 100).toFixed(1)} p.p. desperdiçado)`);
    }
    if (s.layers.defOverflow) {
      s.warnings.push(`Redução + Ignorar DEF passou de 100% (${round1(s.combat.defShred + s.combat.defIgnore)}%)`);
    }
  }

  // 8. Vínculos & Interações Especiais
  if (hasCyrene) {
    const otherHeirs = chrysosSlots.filter((s) => s.char.id !== '1415');
    otherHeirs.forEach((h) => {
      const ode = CYRENE_ODES_SUMMARY[h.char.id];
      if (ode) {
        cyreneOdes.push({
          char: h.char,
          title: ode.title,
          effect: ode.effect
        });
      }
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

  // 9. Cálculo de Valor de Ação (AV), Avanços e Speed Tuning (Ciclo 0 = 150 AV | Ciclo 1 = 250 AV)
  let teamDddAdvance = 0;
  for (const s of activeSlots) {
    if (s.slot.advancePreset === 'ddd1') teamDddAdvance = Math.max(teamDddAdvance, 0.16);
    if (s.slot.advancePreset === 'ddd5') teamDddAdvance = Math.max(teamDddAdvance, 0.24);
  }

  const timeline = [];
  for (const s of activeSlots) {
    const spd = Math.max(1, s.combat.spd || 100);
    const baseAv = 10000 / spd;
    s.av = round2(baseAv);

    const preset = s.slot.advancePreset || 'none';
    const firstTurnFactor = preset === 'vonwacq' ? 0.6 : 1.0;
    const eagleBonus = preset === 'eagle' ? 0.25 : 0;

    let currentAv = baseAv * firstTurnFactor;
    let c0Count = 0;
    let c1Count = 0;

    for (let turn = 1; turn <= 5; turn++) {
      if (currentAv <= 150.05) {
        c0Count++;
        timeline.push({
          slotIndex: s.index,
          char: s.char,
          turn,
          av: round1(currentAv),
          spd: round1(spd),
          tag: turn === 1 && preset === 'vonwacq' ? 'Vonwacq' : turn === 2 && eagleBonus ? 'Águia' : ''
        });
      }
      if (currentAv <= 250.05) c1Count++;

      const adv = (turn === 1 ? teamDddAdvance : 0) + (turn === 1 ? eagleBonus : 0);
      currentAv += baseAv * Math.max(0.2, 1 - adv);
    }

    s.actionsCycle0 = c0Count;
    s.actionsCycle1 = c1Count;
  }
  timeline.sort((a, b) => a.av - b.av || a.slotIndex - b.slotIndex);

  // Diagnóstico automático de Speed Tuning
  if (carrySlotObj) {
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
    slots: slotData,
    carry: carrySlotObj,
    conflicts,
    synergies,
    cyreneOdes,
    timeline,
    speedNotes
  };
}
