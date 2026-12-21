import { ACTIONS } from './action-contract.js?v=33';

// As tags buffs* de atributos descrevem benefícios para aliados. Um bônus só pessoal não basta.
// Dicionário esparso. Acrescentar uma chave não muda nenhuma declaração anterior.
export const AUDIT = ['audited_full_e0_e6','phase3_partial','catalog_only'];
export const AXES = [
  ['energyModel','grantsAllyEnergy','scalesWithAllyMaxEnergy'],
  ['summonKind','grantsSummonToAlly','buffsSummon'],
  ['selfHpDrain','teamHpDrain','wantsHpLoss','convertsHealToCharge','providesShield','providesMainHeal','providesSecondaryHeal','reducesDamageTaken'],
  ['primaryScaling','buffsAtk','buffsHp','buffsCrit','buffsDamage','buffsEffectHitRate','hasConditionalBranch'],
  ['actionProfile','followUp','counterAttack','elation','breakAttack'],
  ['actionAdvance100','teamActionAdvance','extraTurn','teamSpdAura','selfSpeed','prefersSlowBuild','wantsToBeHit','delaysOrFreezesEnemy'],
  ['exclusiveTerritory','deploysZoneOrField','fieldTicksOnOwnTurn'],
  ['pathRequirement','chrysosHeir','frequentDebuffer','heavySpConsumer','spGenerator','enablesSuperBreak','dotApplier','dotDetonator']
];
export const TAGS = AXES.flat();
const choices = {
  energyModel:['standard','zero_counter'],
  summonKind:['none','action_bar_summon','memosprite'],
  primaryScaling:['atk','hp','def','break','ehr','elation','fixed'],
  actionProfile:['contract'],
  pathRequirement:['Warlock','Mage','Memory','Rogue','Knight','Shaman','Warrior','Priest','Elation']
};
export function validateMechanics(rule) {
  const {auditStatus,mechanics,id}=rule;
  if(!AUDIT.includes(auditStatus) || !mechanics || Array.isArray(mechanics) || typeof mechanics!=='object')
    throw Error('Auditoria mecânica ausente ou inválida '+id);
  if(auditStatus==='audited_full_e0_e6') {
    if(TAGS.some(k=>mechanics[k]==null || mechanics[k]==='unreviewed') ||
        ['energyModel','summonKind','primaryScaling','actionProfile'].some(k=>!choices[k].includes(mechanics[k])) ||
        !Object.hasOwn(ACTIONS,id)) throw Error('Auditoria integral sem perfil completo '+id);
  }
  for(const [key,value] of Object.entries(mechanics)) {
    if(!TAGS.includes(key)) throw Error('Tag desconhecida '+key+' em '+id);
    if(value===false || value==='unreviewed') continue;
    if(!(choices[key]?.includes(value) ?? (value===true))) throw Error('Valor inválido '+key+' em '+id);
    if(key==='actionProfile' && !ACTIONS[id]) throw Error('Ações sem contrato '+id);
  }
}

// O perfil aponta para o registro de ações. A elegibilidade efetiva é a de inspectActions.
export function mechanicsOf(rule, actions) {
  const tags=Object.fromEntries(TAGS.map(key=>[key,rule?.mechanics?.[key] ?? 'unreviewed']));
  const profile=tags.actionProfile==='contract';
  return {auditStatus:rule?.auditStatus ?? 'catalog_only',tags,
    actions:profile ? {natural:ACTIONS[rule.id], ...actions} : null,
    unreviewed:TAGS.filter(key=>tags[key]==='unreviewed')};
}
