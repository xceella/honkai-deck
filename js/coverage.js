import { ID, EX_MATERIAL } from './engine-contract.js?v=28';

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
  if (slot.exEidolon) {
    if (!EX_MATERIAL[id]) bad('EX incompatível com este personagem');
    else note(s,char,'partial','EX ativo • material ' + EX_MATERIAL[id] + ' • efeito ainda sem regra');
  }
  if (rule?.hasZeroMaxEnergy) note(s,char,'inactive','Contador próprio • Energia máxima 0, regeneração desativada');
  if (id === ID.mortenaxblade) {
    note(s,char,'covered',slot.field ? 'Campo e Abraço ativos • Suprema Nv. 10 e rastro • índice geral' : 'Campo e Abraço desativados');
    if (e >= 1) note(s,char,slot.field ? 'covered':'inactive','E1 • redução de RES sob Campo');
    if (e >= 2) note(s,char,'partial','E2 • Ataques Extras, Supremas e Carga pendentes' + (e>2?' até E'+e:''));
  } else if (id === ID.robinsummeretto) {
    const limit = 50 + (e >= 2 ? rule.e2.vibesCapIncrease : 0);
    if (!Number.isInteger(slot.vibes) || slot.vibes < 0 || slot.vibes > limit ||
        !Number.isInteger(slot.birds) || slot.birds < 0 || slot.birds > 3 || slot.field && slot.birds !== 3)
      bad('Cenário inválido • 0–' + limit + ' Vibrações, Campo exige 3 pássaros');
    note(s,char,'covered','Talento Nv. 10 • Campo ' + (slot.field?'ativo':'inativo') + ' • ' +
      slot.vibes + ' Vibrações • ' + slot.birds + ' pássaros Nv. 6');
    if (e >= 2) note(s,char,'covered','E2 [' + rule.e2.source + '] • +20 no limite e +18% PEN de RES');
    if (e >= 1) note(s,char,'partial','E1 • Dano Verdadeiro pendente' + (e>2?' • E3–E'+e+' pendente':''));
  } else if (id === ID.ruanmei && e <= 1) {
    note(s,char,'covered','Melodia, Campo e rastros ativos • E' + e);
  } else {
    const pending = id === ID.himekonova ? 'Assistência e protocolos' :
      id === ID.cyrene ? 'Odes e efeitos específicos de alvo' :
      rule?.variant === 'novaflare' ? 'Kit Novaflare e rastros' : 'Kit e rastros';
    note(s,char,'partial',pending + ' • E' + e + ' sem validação integral');
  }

  if (slot.coneId) {
    const r = catalog.rules.cones[slot.coneId];
    if (!cone) note(s,{id:slot.coneId,name:'Cone'},'invalid','ID desconhecido');
    else if (cone.path !== char.path) note(s,cone,'inactive','Caminho incompatível • somente atributos de base');
    else if (!Number.isInteger(slot.superimpose) || slot.superimpose < 1 || slot.superimpose > 5)
      note(s,cone,'invalid','Sobreposição fora de S1–S5');
    else if (cone.id === ID.wildfire) note(s,cone,'inactive','Proteção e cura fora do índice ofensivo');
    else if (cone.id === ID.moon) {
      const branch = ['atkPct','critDmg','err'].indexOf(slot.moonBranch);
      if (branch < 0) note(s,cone,'partial','Segredo • selecione um dos três efeitos aleatórios');
      else {
        const values = cone.params.map(row => 100 * row[branch]);
        s.coneRule = {...r,stackKey:r.stackKey + '_' + slot.moonBranch,teamEffects:[{stat:slot.moonBranch,values}]};
        note(s,cone,'covered','Segredo S' + slot.superimpose + ' • ' + ['ATQ','Dano CRIT','Reg. de Energia'][branch]);
      }
    } else {
      note(s,cone,'partial',cone.skillName + ' S' + slot.superimpose + (r ? ' • curva/ativação pendente' : ' • passiva sem regra'));
      if (r && !r.suspended) s.coneRule = r;
    }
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
    note(s,item,'inactive','2p estático • informe a ficha já equipada, sem soma adicional');
    if (split && type === 'cavern' && (setId === ID.poet || catalog.rules.sets[setId]?.bonus2p)) continue;
    if (![ID.poet,ID.fleet,ID.lushaka].includes(setId))
      note(s,item,'partial',parts + (catalog.rules.sets[setId] ? ' • condições ainda não auditadas' : ' • sem regra'));
    if (setId === ID.lushaka) note(s,item,s.index === 0?'inactive':'covered','2p • concede ATQ ao slot 1 se portador em outra posição');
  }
}
