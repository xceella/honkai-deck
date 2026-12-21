import { ID } from './engine-contract.js?v=32';
import { note } from './coverage.js?v=32';

// Ações de dano da variante auditada. Ações de suporte não são golpes.
// Os tipos gerais de Quebra continuam sujeitos ao bloqueio de Tenacidade.
const basic=['basic'], skill=['basic','skill'], ult=['basic','ult'];
const direct=['basic','skill','ult'], extra=[...direct,'follow'];
export const ACTIONS = {
  [ID.mydei]:direct, [ID.phainon]:direct, [ID.castorice]:skill, [ID.cyrene]:basic,
  [ID.tribbie]:[...ult,'follow'], [ID.hyacine]:basic, [ID.cerydra]:ult,
  [ID.evernight]:basic, [ID.danhengpt]:ult, [ID.aglaea]:basic,
  [ID.anaxa]:direct, [ID.cipher]:extra, [ID.hysilens]:direct, [ID.playergirl4]:basic,
  [ID.sunday]:basic, [ID.robin]:basic, [ID.bronya]:basic, [ID.sparkle]:basic,
  [ID.acheron]:direct, [ID.kafka]:extra, [ID.blackswan]:direct, [ID.huohuo]:basic,
  [ID.sam]:skill, [ID.ruanmei]:basic, [ID.himekonova]:[...ult,'assist'],
  [ID.robinsummeretto]:basic, [ID.mortenaxblade]:extra, [ID.dahlia]:extra,
  [ID.pela]:direct, [ID.jiaoqiu]:direct, [ID.fugue]:ult, [ID.fuxuan]:ult, [ID.theherta]:direct
};
const skillTypes={basic:'Normal',skill:'BPSkill',ult:'Ultra',follow:'Talent',assist:'Assist'};

export function inspectActions(s,slots,carry) {
  const {char,slot:q,kit}=s;
  const id=char.id;
  const bad=reason=>note(s,char,'invalid',reason);
  const allies=slots.filter(t=>t!==s && t.kit);
  const has=id=>allies.some(t=>t.char.id===id);
  const types=new Set(kit.skills.map(sk=>sk.type));
  const reviewed=kit.variant!=='legacy' && ACTIONS[id];
  const allowed=new Set(['general','break','superBreak']);
  for(const action of reviewed || direct) if(types.has(skillTypes[action])) allowed.add(action);
  if(id===ID.mydei && q.vengeance) allowed.delete('basic');
  if(id===ID.phainon && !q.transformed) allowed.delete('ult');
  if(id===ID.mortenaxblade) {
    const limit=kit.bySkill['150704'].row[0]-(q.eidolon>=2?7:0);
    // Uma seleção antiga de Ataque Extra significa o instante em que a Carga atingiu o teto.
    q.charge??=limit;
    s.chargeLimit=limit;
    if(!Number.isInteger(q.charge) || q.charge<0 || q.charge>limit) bad('Carga fora de 0–'+limit);
    if(!q.field) for(const a of ['skill','follow','ult']) allowed.delete(a);
    if(!q.aboveOneHp) {
      allowed.delete('skill');
      allowed.delete('follow');
    }
    if(q.charge!==limit) allowed.delete('follow');
    if(q.attackType==='follow' && allowed.has('follow'))
      note(s,char,'covered','[150704] Campo ativo • Carga '+limit+'/'+limit+' • PV atuais acima de 1');
  }
  // E2 converte uma Suprema que causa dano. Não concede um novo botão de Ataque Extra.
  const converted=q.attackType==='ult' && allowed.has('ult') &&
    slots.some(t=>t.char?.id===ID.mortenaxblade && t.slot.eidolon>=2 && t.kit);
  const bond=s===carry && slots.some(t=>t.char?.id===ID.danhengpt && t.kit?.bySkill['141404']);
  const native=id===ID.jingyuan && kit.bySkill['120404'];
  const summonSource=bond?'Alma de Dragão • Companheiro de Vínculo':native?'Senhor dos Raios':null;
  const memo=types.has('MemospriteSkill') || types.has('MemospriteTalent');
  s.actions={allowed:[...allowed],converted,memo,summonSource,
    canProc:id===ID.acheron && q.exEidolon && q.attackType==='ult' && allies.length>0,
    canDeicide:id===ID.mydei && q.vengeance && q.ode && has(ID.cyrene) && q.attackType==='skill'};
  if(!allowed.has(q.attackType)) bad('Ataque incompatível com o kit ou estado atual');
  if(typeof q.hasSummon!=='boolean' || (q.hasSummon && !summonSource)) bad('Invocação sem fonte • confira o Companheiro de Vínculo');
  if(q.memoActive && !memo) bad('Memoespírito não pertence ao kit');
  if(q.exProc && !s.actions.canProc) bad('O disparo EX exige Acheron com EX, Suprema e um aliado atacando um alvo com Nó');
  if(q.deicide && !s.actions.canDeicide) bad('Deicida exige a Perícia em Vingança e a Ode de Cyrene');
  // [140702] A Perícia é substituída por [140709] enquanto o Dragão está em campo.
  if(id===ID.castorice && q.memoActive && q.attackType==='skill') q.dragonStrike=true;
  if(q.dragonStrike && (id!==ID.castorice || !q.memoActive || q.attackType!=='skill'))
    bad('Garraespectral exige Castorice, Perícia e Dragão');
  if(summonSource) {
    q.hasSummon=true;
    note(s,char,'covered',summonSource);
  }
  if(converted) note(s,char,'covered','[150702] E2 de Mortenax • Suprema também conta como Ataque Extra');
}
