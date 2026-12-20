import { prepareEquipment, applyEquipment } from './equipment.js?v=31';
import { verifyEngineIntegrity, resolveKit } from './catalog-resolver.js?v=31';
import { ID } from './engine-contract.js?v=31';
import { inspectActions } from './action-contract.js?v=31';
import { inspectSlot, inspectBirds, note, sourceOf, stateOf } from './coverage.js?v=31';

import { applyCharacters, scenarioFields } from './character-effects.js?v=31';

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
        charId: ID.mydei, attackType:'skill', ode:true, deicide:true,
        gear:{[ID.blood]:{state:'high'},[ID.scholar]:{state:'on'}},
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
        charId: ID.tribbie, primaryHit:true, gear:{[ID.flower]:{state:'on'}},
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
        charId: ID.cyrene, memoActive:true,
        gear:{[ID.love]:{state:'both'},[ID.rebuild]:{state:'on'}},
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
        charId: ID.hyacine, memoActive:true,
        gear:{[ID.rainbow]:{state:'on',extra:'off'},[ID.goddess]:{state:'on'}},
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

function computeEffectiveLayers(combat, primaryStat, enemy, {independent=1,coefficient=1}={}) {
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
    baseStatValue * dmgMult * critMult * defMult * resMult * vulnMult * toughnessMult * trueDmgMult * independent * coefficient;

  return {
    primaryStat, independent, coefficient, critDmg:combat.critDmg,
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
    raw:effectiveIndex, effectiveIndex: Math.round(effectiveIndex)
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

// A ficha fora de combate é comum. Bônus dirigidos ao portador não
// atravessam para o Dragão. Ambos escalam com os PV finais de Castorice.
function closeAction(s,enemy) {
  const strike={...s.combat};
  for(const [key,delta] of Object.entries(s.attack)) if(Object.hasOwn(strike,key)) strike[key]+=delta;
  if(s.attack.fixedCrit) strike.critRate=s.attack.fixedCrit;
  const metric=s.action ? {kind:'action_estimate',...s.action} :
    {kind:'normalized_100',id:s.slot.attackType,scope:'reference',coefficients:[1],label:'Índice Efetivo • base 100%'};
  const part=(stats,coefficient)=>computeEffectiveLayers(stats,s.primaryStat,enemy,{...s.attack,coefficient});
  const hero=part(strike,metric.coefficients[0]);
  if(metric.scope!=='joint') return {metric,layers:hero};
  const memo={...s.memoBase,hp:s.combat.hp};
  for(const [stat,bonus] of Object.entries(s.memoBonuses))
    if(Object.hasOwn(memo,stat) && stat!=='hp') memo[stat]+=bonus;
  const dragon=part(memo,metric.coefficients[1]);
  const raw=hero.raw+dragon.raw;
  return {metric,layers:{...hero,parts:[hero,dragon],raw,effectiveIndex:Math.round(raw)}};
}

export function evaluateTeam({ team, catalog }) {
  const integrity = verifyEngineIntegrity(catalog);
  if (!integrity.valid) return {
    state:'invalid', blocked:true, integrity, carry:null, comparisonKey:null, slots:[],
    coverage:integrity.errors.map(reason => ({source:'Catálogo', state:'invalid',reason}))
  };
  const { charsMap, conesMap, relicsMap, rules } = catalog;
  const { characters:charRules } = rules;
  const carryIndex = Math.min(3, Math.max(0, Number(team.carrySlot) || 0));
  const isDoubleDps = team.teamMode === 'double_dps';
  const enemy = {
    level: Number(team.enemy?.level) || 95,
    res: Number(team.enemy?.res ?? 0),
    broken: Boolean(team.enemy?.broken)
  };

  // Normalização transitória. Saves antigos continuam exportáveis sem regravação.
  const savedSlots=Array.isArray(team.slots)?team.slots:[];
  const ids=savedSlots.map(s=>String(s?.charId??'')).filter(Boolean);
  const teamError=!Array.isArray(team.slots) || savedSlots.length>4 ? 'Equipe inválida • máximo de quatro slots' :
    new Set(ids).size!==ids.length ? 'Equipe inválida • personagem repetido' : null;
  const slotData = savedSlots.map((saved, idx) => {
    const slot = { ...createEmptySlot(), ...saved };
    for (const key of ['charId','coneId','relic1Id','relic2Id','planarId'])
      if (slot[key] != null) slot[key] = String(slot[key]);
    slot.field ??= slot.charId === ID.mortenaxblade;
    if (slot.charId===ID.robinsummeretto && slot.robinTargetId) {
      const target=team.slots.findIndex(t=>String(t.charId)===String(slot.robinTargetId));
      slot.robinTarget=target<0?null:target;
    }
    slot.birds ??= 0;
    slot.vibes ??= 0;
    slot.combustion ??= true;
    slot.sheetMode ??= 'equipped';
    slot.attackType ??= 'general';
    slot.hasSummon ??= false;
    slot.memoActive ??= slot.charId===ID.robinsummeretto ? slot.birds>0 : [ID.evernight,ID.playergirl4,ID.cyrene,ID.castorice,ID.hyacine].includes(slot.charId);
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
      index: idx, references:new Set(),
      attack:{critDmg:0,critRate:0,defIgnore:0,resShred:0,vuln:0,dmgBonus:0,atk:0,independent:1,coefficient:1},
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
    if(s.char && stateOf(s.coverage)!=='invalid') {
      try {
        s.kit=resolveKit(catalog,s.char.id,s.slot.eidolon,s.slot.variant);
        inspectBirds(s);
        s.fields=scenarioFields(s.char.id,slotData.map(t=>t.slot),s.slot);
        for(const [key,label,initial,max] of s.fields) {
          const value=s.slot[key]??=initial;
          if(typeof value!==typeof initial || (max!=null && (!Number.isInteger(value)||value<0||value>max)))
            note(s,s.char,'invalid','Cenário inválido • '+label);
        }
      } catch(err) { note(s,s.char,'invalid',err.message); }
    }
  }
  const selected=slotData[carryIndex]?.char ? slotData[carryIndex] : slotData.find(t=>t.char);
  for(const s of slotData) {
    if(s.kit) {
      try { inspectActions(s,slotData,selected); }
      catch(error) { note(s,s.char,'invalid',error.message); }
    }
    if(teamError && s.char) note(s,s.char,'invalid',teamError);
    if (!teamError && stateOf(s.coverage)!=='invalid') prepareEquipment(s,slotData);
    s.memoBase=createLayerBucket(s.build);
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
    if (!Number.isFinite(value)) throw new Error('Parâmetro inválido '+stat);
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
      atk: `+${cleanVal} ATQ`,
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
    if (stat !== 'defZero' && value===0) return;
    applyStatToBucket(target, target.solo, stat, value);
    applyStatToBucket(target, target.combat, stat, value);
    const line = recordStatSource(target, stat, value, sourceLabel, sourceOf(target.char), 'próprio');
    target.soloSources.push(line);
  };

  const addTeamBuff = (target, stat, value, sourceLabel, ownerName,shared=false) => {
    if (!target?.char || value===0 || (stat === 'err' && target.char.maxSp === 0)) return;
    applyStatToBucket(target, target.combat, stat, value);
    if(shared && target.slot.memoActive) applyStatToBucket(target,target.memoBase,stat,value);
    recordStatSource(
      target,
      stat,
      value,
      sourceLabel,
      ownerName || target.char.displayName,
      ownerName === sourceOf(target.char) ? 'próprio' : 'equipe'
    );
  };

  const pushWarning = (slotObj, message) => {
    slotObj.warnings.push(message);
    buildWarnings.push({
      charName: slotObj.char.displayName,
      message
    });
  };

  const carrySlotObj = activeSlots.includes(slotData[carryIndex]) ? slotData[carryIndex] : activeSlots[0] || null;
  const teamIds=new Set(activeSlots.map(s=>s.char.id));
  const elationCount=activeSlots.filter(s=>s.char.path==='Elation').length;
  const apply=(actors,slots,carry,odes,issues)=>{
    const api={addSoloBuff,addTeamBuff,formatEffectText};
    applyCharacters(actors,slots,carry,enemy,odes,{
      ...api,applyGear:()=>applyEquipment(actors,slots,issues,api)
    });
  };
  try {
    // Repete a ação sem aliados. Preserva condições pessoais e posição,
    // sem reaplicar os bônus estáticos ou realimentar a fotografia da equipe.
    const soloCases=activeSlots.map(s=>({
      ...s,slot:{...s.slot,hasSummon:s.char.id===ID.jingyuan && s.slot.hasSummon},
      actions:{...s.actions,converted:s.char.id===ID.mortenaxblade && s.actions.converted},
      attack:{...s.attack},memoBonuses:{...s.memoBonuses},memoBase:{...s.memoBase},
      combat:{...s.combat},solo:{...s.solo},coverage:[],references:new Set(),
      soloSources:[],buffSources:[],statSources:createStatSources()
    }));
    apply(activeSlots,slotData,carrySlotObj,cyreneOdes,conflicts);
    for(const solo of soloCases) {
      const s=slotData[solo.index];
      Object.assign(s,closeAction(s,enemy));
      const isolated=[];
      isolated[solo.index]=solo;
      apply([solo],isolated,solo,[],[]);
      s.solo=solo.combat;
      s.soloLayers=closeAction(solo,enemy).layers;
    }
  } catch(error) {
    if(carrySlotObj) note(carrySlotObj,carrySlotObj.char,'invalid',error.message);
    else throw error;
  }
  for (const s of activeSlots) {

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

    if (s.layers?.defOverflow) {
      pushWarning(s, `Redução + Ignorar DEF passou de 100% (${round1(s.combat.defShred + s.combat.defIgnore)}%)`);
    }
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
  if(teamError && !coverage.length) coverage.push({source:'Equipe',state:'invalid',reason:teamError});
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
    team.teamMode,carrySlotObj.char.id,enemy,carrySlotObj.metric,slotData.map(s => s.char ? [s.estimated,s.slot.sheetMode,s.slot.attackType] : null)]);
  return {
    state, coverage, integrity, blocked, comparisonKey, metric:blocked?null:carrySlotObj.metric,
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
