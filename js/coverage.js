import { ID, EX_MATERIAL } from './engine-contract.js?v=33';

export const LABELS = {
  covered: 'Coberto', inactive: 'Inativo / Fora do escopo',
  partial: 'Parcial / Sem regra', invalid: 'Inválido'
};

export const sourceOf = item => '[' + item.id + '] ' + (item.displayName || item.name);
export function note(s, item, state, reason) {
  s.coverage.push({ state, id: item.id, source: sourceOf(item), reason });
}

export function stateOf(entries) {
  return ['invalid','partial','covered','inactive'].find(k => entries.some(x => x.state === k)) ?? 'inactive';
}

export function inspectSlot(s, catalog) {
  const { slot, char, cone, rule } = s;
  if (!char) {
    if (slot.charId) note(s, { id:slot.charId, name:'Personagem' },'invalid','ID ausente no catálogo');
    return;
  }
  const id = char.id;
  const e = slot.eidolon;
  const bad = reason => note(s, char, 'invalid',reason);
  if (!Number.isInteger(e) || e < 0 || e > 6) bad('Eidolon fora de E0–E6');
  if (!Object.values(s.build).every(Number.isFinite)) bad('Atributo inválido');
  if (typeof slot.field !== 'boolean' || typeof slot.combustion !== 'boolean') bad('Estado de combate inválido');
  if (typeof slot.exEidolon !== 'boolean') bad('Flag EX inválida');
  if (slot.exEidolon && !EX_MATERIAL[id]) bad('EX incompatível com este personagem');
  if (rule?.hasZeroMaxEnergy) note(s,char,'inactive','Contador próprio • Energia máxima 0, regeneração desativada');
  if (slot.coneId) {
    const r = catalog.rules.cones[slot.coneId];
    if (!cone) note(s,{id:slot.coneId,name:'Cone'},'invalid','ID desconhecido');
    else if (cone.path !== char.path) note(s,cone,'inactive','Caminho incompatível • somente atributos de base');
    else if (!Number.isInteger(slot.superimpose) || slot.superimpose < 1 || slot.superimpose > 5)
      note(s,cone,'invalid','Sobreposição fora de S1–S5');
    else if (!r) note(s,cone,'partial',cone.skillName+' S'+slot.superimpose+' • passiva sem regra');
    else s.coneRule = r;
  }

  const split = slot.relic2Id && slot.relic1Id !== slot.relic2Id;
  for (const [key,type] of [['relic1Id','cavern'],['relic2Id','cavern'],['planarId','planar']]) {
    const setId = slot[key];
    if (!setId || (key === 'relic2Id' && !split)) continue;
    const item = catalog.relicsMap.get(setId);
    if (!item || item.type !== type || (key === 'relic2Id' && !slot.relic1Id)) {
      note(s,item ?? {id:setId,name:'Conjunto'},'invalid','Família ou montagem inválida');
      slot[key] = null;
      continue;
    }
    const parts = type === 'planar' || split ? '2p' : '4p';
    const r = catalog.rules.sets[setId];
    if (!r) note(s,item,'partial',parts+' • sem regra');
    else s.setRules.push({item,rule:r,parts});
  }
}

export function inspectBirds(s) {
  const {slot,char,rule,kit}=s;
  const e=slot.eidolon;
  const bad=reason=>note(s,char,'invalid',reason);
  if (char.id === ID.robinsummeretto) {
    const talent=kit.bySkill['151204'].row;
    const limit=talent[4]+(e>=2 ? rule.e2.vibesCapIncrease : 0);
    const {birds,vibes,field}=slot;
    // Gravi pode ainda não ter sido invocado. Após entrar em Agitação a
    // contagem regressiva conserva o trio até consumir a última Vibração.
    const entering=vibes>=talent[6]?3:vibes>=talent[5]?2:1;
    const validBirds=vibes===0 ? [0] : [...new Set([0,entering,3])];
    s.birdOptions={limit,validBirds};
    if(!Number.isInteger(vibes) || vibes<0 || vibes>limit || !validBirds.includes(birds) ||
       field!==(birds===3) || slot.memoActive!==(birds>0))
      bad('Vibrações de 0 a '+limit+' • Gravi chama Batera em '+talent[5]+' e Midi em '+talent[6]+
        '. O trio mantém o Campo até zero. Confira os pássaros e o Memoespírito.');
    else note(s,char,'covered','[151204 / 1151203] '+(field?'Agitação':'Sem Campo')+
      ' • '+vibes+' Vibrações • '+birds+' pássaros');
    if (e >= 2) note(s,char,'covered','Exceção editorial revisada • E2 [' + rule.e2.source + '] • +20 no limite e +18% PEN de RES');
  }
}
