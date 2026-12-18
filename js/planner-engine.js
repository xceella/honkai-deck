// Motor matemático do Planejador (Bancada de Times)
// Calcula atributos em combate, repasses dinâmicos, conflitos de stackKey, AV/Ciclo 0 e Vínculos/Odes.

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
    relic2Id: null, // se null ou igual a relic1Id => 4p; se diferente => 2p+2p
    planarId: null,
    // Stats de build (editáveis; null significa usar estimativa automática)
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
    slots: [createEmptySlot(), createEmptySlot(), createEmptySlot(), createEmptySlot()]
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

  return {
    hp: Math.round(baseHp * (isHpScaler ? 2.45 : 1.35) + 705),
    atk: Math.round(baseAtk * (isDps && !isHpScaler && !isDefScaler ? 1.85 : 1.25) + 352),
    def: Math.round(baseDef * (isDefScaler ? 2.4 : 1.15)),
    spd: Math.round(baseSpd + (isDps ? 25 : 34)),
    critRate: isDps && !isBreak ? 70 : 15,
    critDmg: isCritSupport ? 210 : isDps && !isBreak ? 160 : 60,
    breakEffect: isBreak ? 200 : 15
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

  // 1. Prepara base de cada slot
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
      base: { hp: baseHp, atk: baseAtk, def: baseDef, spd: baseSpd },
      build,
      combat: {
        hp: build.hp,
        atk: build.atk,
        def: build.def,
        spd: build.spd,
        critRate: build.critRate,
        critDmg: build.critDmg,
        breakEffect: build.breakEffect,
        dmgBonus: 0,
        resPen: 0,
        defShred: 0,
        vuln: 0,
        trueDmg: 0
      },
      buffSources: [],
      warnings: []
    };
  });

  const activeSlots = slotData.filter((s) => s.char);
  const conflicts = [];
  const synergies = [];
  const cyreneOdes = [];

  // Helpers para aplicar buffs
  const addBuff = (target, stat, value, sourceLabel) => {
    if (!target || !target.char || !value) return;
    if (stat === 'atkPct') {
      target.combat.atk += Math.round((target.base.atk || target.build.atk * 0.5) * (value / 100));
      target.buffSources.push(`${sourceLabel}: +${value}% ATQ`);
    } else if (stat === 'atkFlat') {
      target.combat.atk += Math.round(value);
      target.buffSources.push(`${sourceLabel}: +${Math.round(value)} ATQ`);
    } else if (stat === 'hpPct') {
      target.combat.hp += Math.round((target.base.hp || target.build.hp * 0.5) * (value / 100));
      target.buffSources.push(`${sourceLabel}: +${value}% PV`);
    } else if (stat === 'hpFlat') {
      target.combat.hp += Math.round(value);
      target.buffSources.push(`${sourceLabel}: +${Math.round(value)} PV`);
    } else if (stat === 'spdPct') {
      target.combat.spd = Number((target.combat.spd + target.base.spd * (value / 100)).toFixed(1));
      target.buffSources.push(`${sourceLabel}: +${value}% VEL`);
    } else if (stat === 'spdFlat') {
      target.combat.spd = Number((target.combat.spd + value).toFixed(1));
      target.buffSources.push(`${sourceLabel}: +${value} VEL`);
    } else if (stat === 'critRate') {
      target.combat.critRate = Number((target.combat.critRate + value).toFixed(1));
      target.buffSources.push(`${sourceLabel}: +${value}% Taxa CRIT`);
    } else if (stat === 'critDmg') {
      target.combat.critDmg = Number((target.combat.critDmg + value).toFixed(1));
      target.buffSources.push(`${sourceLabel}: +${Number(value).toFixed(1).replace('.0', '')}% Dano CRIT`);
    } else if (stat === 'breakEffect') {
      target.combat.breakEffect = Number((target.combat.breakEffect + value).toFixed(1));
      target.buffSources.push(`${sourceLabel}: +${Number(value).toFixed(1).replace('.0', '')}% Quebra`);
    } else if (['dmgBonus', 'resPen', 'defShred', 'vuln', 'trueDmg'].includes(stat)) {
      target.combat[stat] = Number((target.combat[stat] + value).toFixed(1));
      const names = {
        dmgBonus: 'Dano',
        resPen: 'PEN de RES',
        defShred: 'Red. DEF',
        vuln: 'Vulnerabilidade',
        trueDmg: 'Dano Verdadeiro'
      };
      target.buffSources.push(`${sourceLabel}: +${value}% ${names[stat]}`);
    }
  };

  const applyToTeam = (stat, value, sourceLabel) => {
    activeSlots.forEach((t) => addBuff(t, stat, value, sourceLabel));
  };

  const carrySlotObj = slotData[carryIndex]?.char ? slotData[carryIndex] : activeSlots[0] || null;

  // 2. Detector de Conflitos de Cones & Relíquias (stackKey não acumulável)
  const coneStackGroups = new Map();
  const relicStackGroups = new Map();

  for (const s of activeSlots) {
    // Cone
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

    // Relíquia 4p
    const is4p = s.slot.relic1Id && (!s.slot.relic2Id || s.slot.relic2Id === s.slot.relic1Id);
    if (is4p) {
      const rRule = relicRules[String(s.slot.relic1Id)];
      if (rRule?.stackKey) {
        if (!relicStackGroups.has(rRule.stackKey)) relicStackGroups.set(rRule.stackKey, []);
        relicStackGroups.get(rRule.stackKey).push({ slotObj: s, rule: rRule, setId: s.slot.relic1Id });
      }
    }
  }

  // Resolve conflitos de Cones (mantém maior Sobreposição)
  const winningConeSlots = new Set();
  for (const [key, entries] of coneStackGroups.entries()) {
    entries.sort((a, b) => b.rank - a.rank);
    const winner = entries[0];
    winningConeSlots.add(`${winner.slotObj.index}_${key}`);

    if (entries.length > 1) {
      const names = entries.map((e) => `${e.slotObj.char.displayName} (S${e.rank})`).join(' e ');
      const msg = `Cone não acumulável: ${winner.rule.nonStackLabel || winner.slotObj.cone?.name} equipado em ${names}. O motor aplicou apenas ${winner.slotObj.char.displayName} (S${winner.rank}).`;
      conflicts.push({ type: 'cone', label: winner.rule.nonStackLabel || 'Cone duplicado', message: msg });
      entries.forEach((e, idx) => {
        e.slotObj.warnings.push(
          idx === 0
            ? `Conflito de Cone: prevalece S${e.rank}`
            : `Cone anulado por duplicidade (${winner.slotObj.char.displayName})`
        );
      });
    }
  }

  // Resolve conflitos de Relíquias 4p
  const winningRelicSlots = new Set();
  for (const [key, entries] of relicStackGroups.entries()) {
    const winner = entries[0];
    winningRelicSlots.add(`${winner.slotObj.index}_${key}`);

    if (entries.length > 1) {
      const names = entries.map((e) => e.slotObj.char.displayName).join(' e ');
      const msg = `Relíquia 4p não acumulável: ${winner.rule.nonStackLabel} equipada em ${names}. O bônus de equipe foi contado apenas uma vez.`;
      conflicts.push({ type: 'relic', label: winner.rule.nonStackLabel || 'Conjunto 4p duplicado', message: msg });
      entries.forEach((e, idx) => {
        e.slotObj.warnings.push(idx === 0 ? 'Conflito de 4p (1x aplicado)' : 'Efeito 4p duplicado (anulado)');
      });
    }
  }

  // 3. Aplica efeitos de Cones de equipe/alvo (respeitando stackKey)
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
        addBuff(carrySlotObj, ef.stat, val, label);
      });
    }
  }

  // 4. Aplica efeitos de Relíquias 4p e Ornamentos 2p de equipe/alvo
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
            addBuff(carrySlotObj, stat, val, `${rSet?.name || '4p'} (4p)`);
          });
        }
      }
    }

    if (s.slot.planarId) {
      const pRule = relicRules[String(s.slot.planarId)];
      const pSet = relicsMap.get(String(s.slot.planarId));
      if (pRule) {
        if (pRule.team2p) {
          Object.entries(pRule.team2p).forEach(([stat, val]) => {
            applyToTeam(stat, val, `${pSet?.name || 'Ornamento'}`);
          });
        }
        if (pRule.target2p && s.index !== 0 && slotData[0]?.char) {
          Object.entries(pRule.target2p).forEach(([stat, val]) => {
            addBuff(slotData[0], stat, val, `${pSet?.name || 'Lushaka'} (Slot 1)`);
          });
        }
      }
    }
  }

  // 5. Repasses Dinâmicos de Personagens
  const teamIds = new Set(activeSlots.map((s) => s.char.id));
  const eruditionCount = activeSlots.filter((s) => s.char.path === 'Mage').length;
  const nihilityCount = activeSlots.filter((s) => s.char.path === 'Warlock').length;
  const elationCount = activeSlots.filter((s) => s.char.path === 'Elation').length;
  const chrysosSlots = activeSlots.filter((s) => s.rule?.group === 'chrysos');

  for (const s of activeSlots) {
    const id = s.char.id;
    const e = Number(s.slot.eidolon) || 0;
    const name = s.char.displayName;

    // Sunday (1313)
    if (id === '1313' && carrySlotObj && carrySlotObj !== s) {
      const sharedCd = s.build.critDmg * 0.3 + 12;
      addBuff(carrySlotObj, 'critDmg', sharedCd, name);
      addBuff(carrySlotObj, 'critRate', 20, name);
      addBuff(carrySlotObj, 'dmgBonus', 30, name);
      if (e >= 1) addBuff(carrySlotObj, 'defShred', 16, `${name} E1`);
    }

    // Sparkle (1306)
    if (id === '1306' && carrySlotObj) {
      const sharedCd = s.build.critDmg * 0.24 + 45;
      addBuff(carrySlotObj, 'critDmg', sharedCd, name);
      applyToTeam('atkPct', 15, name);
      applyToTeam('dmgBonus', 18, name);
    }

    // Bronya (1101)
    if (id === '1101') {
      const sharedCd = s.build.critDmg * 0.16 + 20;
      applyToTeam('critDmg', sharedCd, name);
      applyToTeam('atkPct', 55, name);
      if (carrySlotObj && carrySlotObj !== s) addBuff(carrySlotObj, 'dmgBonus', 66, `${name} Perícia`);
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
        if (t !== s) addBuff(t, 'spdPct', 10, name);
      });
      applyToTeam('resPen', 25, name);
      applyToTeam('breakEffect', 20, name);
      const dmg = Math.min(36, Math.max(0, Math.floor((s.build.breakEffect - 120) / 10) * 6));
      if (dmg > 0) applyToTeam('dmgBonus', dmg, name);
      if (e >= 1) applyToTeam('defShred', 20, `${name} E1`);
    }

    // Cerydra (1412)
    if (id === '1412' && carrySlotObj && carrySlotObj !== s) {
      addBuff(carrySlotObj, 'atkFlat', s.build.atk * 0.24, name);
      addBuff(carrySlotObj, 'spdFlat', 20, name);
      addBuff(s, 'spdFlat', 20, name);
    }

    // Desbravadora (Recordação - 8008)
    if (id === '8008') {
      const sharedCd = s.build.critDmg * 0.12 + 24;
      applyToTeam('critDmg', sharedCd, 'Mem');
      if (carrySlotObj && carrySlotObj !== s) {
        addBuff(carrySlotObj, 'trueDmg', 30, 'Mem (Dano Verdadeiro)');
        if (e >= 1) addBuff(carrySlotObj, 'critRate', 10, 'RMC E1');
      }
    }

    // Desbravadora (Harmonia - 8006)
    if (id === '8006') {
      applyToTeam('breakEffect', 30, 'HMC Suprema');
      if (e >= 4) {
        activeSlots.forEach((t) => {
          if (t !== s) addBuff(t, 'breakEffect', s.build.breakEffect * 0.15, 'HMC E4');
        });
      }
    }

    // Tribbie (1403)
    if (id === '1403') {
      applyToTeam('resPen', 24, name);
      applyToTeam('vuln', 30, name);
      if (e >= 1) applyToTeam('trueDmg', 24, `${name} E1`);
    }

    // Hyacine (1409)
    if (id === '1409') {
      applyToTeam('hpPct', 30, `${name} Suprema`);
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

    // Cyrene (1415)
    if (id === '1415') {
      applyToTeam('trueDmg', 24, `${name} Zona`);
      if (s.combat.spd >= 180) applyToTeam('dmgBonus', 20, `${name} 180+ VEL`);
    }

    // Fu Xuan (1208)
    if (id === '1208') {
      applyToTeam('critRate', 12, `${name} Matriz`);
      applyToTeam('hpFlat', s.build.hp * 0.06, `${name} Matriz`);
    }

    // Pela (1106) / Loba Prateada (1006)
    if (id === '1106') applyToTeam('defShred', 40, `${name} Suprema`);
    if (id === '1006') applyToTeam('defShred', 45, `${name} Suprema`);
    if (id === '1218') applyToTeam('vuln', 35, `${name} Assado`);

    // Mortenax Blade (1507)
    if (id === '1507') {
      applyToTeam('defShred', 30, `${name} Suprema`);
      applyToTeam('vuln', 50, `${name} Suprema`);
    }

    // Mydei (1404) — Conversão própria de PV em Chance de CRIT
    if (id === '1404') {
      const extraCr = Math.min(48, Math.max(0, Math.floor((s.combat.hp - 4000) / 100) * 1.2));
      if (extraCr > 0) addBuff(s, 'critRate', extraCr, 'Mydei (PV → CRIT)');
    }

    // Anaxa (1405) — Regra de Erudição (1 vs 2+)
    if (id === '1405') {
      if (eruditionCount === 1) {
        addBuff(s, 'critDmg', 140, 'Anaxa (1 Erudição)');
      } else if (eruditionCount >= 2) {
        applyToTeam('dmgBonus', 50, 'Anaxa (2+ Erudição)');
      }
    }

    // A Herta (1401) — Regra de Erudição (2+)
    if (id === '1401' && eruditionCount >= 2) {
      applyToTeam('critDmg', 80, 'A Herta (2+ Erudição)');
    }

    // Acheron (1308) — Regra de Inexistência
    if (id === '1308') {
      const otherNihility = nihilityCount - 1;
      const needed = e >= 2 ? 1 : 2;
      if (otherNihility < needed) {
        s.warnings.push(`Acheron precisa de ${needed} aliado(s) de Inexistência (atual: ${otherNihility})`);
      }
    }
  }

  // Verifica overcap de Chance de CRIT (>100%)
  for (const s of activeSlots) {
    if (s.combat.critRate > 100.5) {
      s.warnings.push(`Taxa CRIT em ${s.combat.critRate.toFixed(0)}% (+${(s.combat.critRate - 100).toFixed(0)}% desperdiçado)`);
    }
  }

  // 6. Vínculos & Interações Especiais
  // 6a. Bloco Rosa: Odes da Cyrene
  if (teamIds.has('1415')) {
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

  // 6b. Parcerias & Arquétipos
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
      text: 'Kafka detona os efeitos contínuos ativos e concede +100% de ATQ a cada aliado com 75%+ de Acerto de Efeito.'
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

  // 7. Cálculo de Valor de Ação (AV) & Timeline do Ciclo 0 (150 AV)
  const timeline = [];
  for (const s of activeSlots) {
    const spd = Math.max(1, s.combat.spd || 100);
    const avPerTurn = 10000 / spd;
    s.av = Number(avPerTurn.toFixed(1));
    s.actionsCycle0 = Math.floor(150 / avPerTurn);
    s.actionsCycle1 = Math.floor(250 / avPerTurn);

    for (let turn = 1; turn <= 3; turn++) {
      const timeAv = avPerTurn * turn;
      if (timeAv <= 150.05) {
        timeline.push({
          slotIndex: s.index,
          char: s.char,
          turn,
          av: Number(timeAv.toFixed(1)),
          spd
        });
      }
    }
  }
  timeline.sort((a, b) => a.av - b.av || a.slotIndex - b.slotIndex);

  return {
    slots: slotData,
    carry: carrySlotObj,
    conflicts,
    synergies,
    cyreneOdes,
    timeline
  };
}
