import { NOVAFLARE } from './engine-contract.js?v=33';

// Listas revisadas por espaço de nomes. Os ranks novos não constam em char.ranks.
const enhanced = {
  '1004': {"skills":["1100401","1100402","1100403","1100404","1100406","1100407"],"skill_trees":["11004001","11004002","11004003","11004004","11004007","11004101","11004102","11004103","11004201","11004202","11004203","11004204","11004205","11004206","11004207","11004208","11004209","11004210"],"ranks":["1100401","1100402","1100403","1100404","1100405","1100406"]},
  '1005': {"skills":["1100501","1100502","1100503","1100504","1100506","1100507"],"skill_trees":["11005001","11005002","11005003","11005004","11005007","11005101","11005102","11005103","11005201","11005202","11005203","11005204","11005205","11005206","11005207","11005208","11005209","11005210"],"ranks":["1100501","1100502","1100503","1100504","1100505","1100506"]},
  '1006': {"skills":["1100601","1100602","1100603","1100604","1100606","1100607"],"skill_trees":["11006001","11006002","11006003","11006004","11006007","11006101","11006102","11006103","11006201","11006202","11006203","11006204","11006205","11006206","11006207","11006208","11006209","11006210"],"ranks":["1100601","1100602","1100603","1100604","1100605","1100606"]},
  '1102': {"skills":["1110201","1110202","1110203","1110204","1110206","1110207"],"skill_trees":["11102001","11102002","11102003","11102004","11102007","11102101","11102102","11102103","11102201","11102202","11102203","11102204","11102205","11102206","11102207","11102208","11102209","11102210"],"ranks":["1110201","1110202","1110203","1110204","1110205","1110206"]},
  '1205': {"skills":["1120501","1120502","1120503","1120504","1120506","1120507","1120508"],"skill_trees":["11205001","11205002","11205003","11205004","11205007","11205101","11205102","11205103","11205201","11205202","11205203","11205204","11205205","11205206","11205207","11205208","11205209","11205210"],"ranks":["1120501","1120502","1120503","1120504","1120505","1120506"]},
  '1212': {"skills":["1121201","1121202","1121203","1121204","1121206","1121207","1121209"],"skill_trees":["11212001","11212002","11212003","11212004","11212007","11212101","11212102","11212103","11212201","11212202","11212203","11212204","11212205","11212206","11212207","11212208","11212209","11212210"],"ranks":["1121201","1121202","1121203","1121204","1121205","1121206"]},
  '1217': {"skills":["1121701","1121702","1121703","1121704","1121706","1121707"],"skill_trees":["11217001","11217002","11217003","11217004","11217007","11217101","11217102","11217103","11217201","11217202","11217203","11217204","11217205","11217206","11217207","11217208","11217209","11217210"],"ranks":["1121701","1121702","1121703","1121704","1121705","1121706"]},
  '1306': {"skills":["1130601","1130602","1130603","1130604","1130606","1130607"],"skill_trees":["11306001","11306002","11306003","11306004","11306007","11306101","11306102","11306103","11306201","11306202","11306203","11306204","11306205","11306206","11306207","11306208","11306209","11306210"],"ranks":["1130601","1130602","1130603","1130604","1130605","1130606"]},
  '1307': {"skills":["1130701","1130702","1130703","1130704","1130706","1130707"],"skill_trees":["11307001","11307002","11307003","11307004","11307007","11307101","11307102","11307103","11307201","11307202","11307203","11307204","11307205","11307206","11307207","11307208","11307209","11307210"],"ranks":["1130701","1130702","1130703","1130704","1130705","1130706"]},
  '1310': {"skills":["1131001","1131002","1131003","1131004","1131006","1131007","1131008","1131009"],"skill_trees":["11310001","11310002","11310003","11310004","11310007","11310101","11310102","11310103","11310201","11310202","11310203","11310204","11310205","11310206","11310207","11310208","11310209","11310210"],"ranks":["1131001","1131002","1131003","1131004","1131005","1131006"]}
};
const shared = {
  '8008301':['1800701','1800707'],
  '8008302':['1800703','1800705','1800706']
};

function requireLink(ok, id) {
  if (!ok) throw new Error('Vínculo de kit inválido ' + id);
}

export function checkRankLinks(rank) {
  const refs = rank?.level_up_skills;
  requireLink(Array.isArray(refs) && refs.every(ref=>typeof ref?.id==='string') && new Set(refs.map(ref => ref.id)).size === refs.length,
    rank?.id + ' • level_up_skills ausente ou repetido');
}

// Apenas referências revisadas. A origem e a linha permanecem intactas em raw.
export function resolveRankText(rank,skills) {
  if(!rank.desc.includes('#{')) return rank.desc;
  const token='#{series_ref_skill_desc:UIText_SeriesSkillDescFormat,151129,2}';
  const skill=skills['151129'], row=skill?.params?.[1];
  requireLink(rank.id==='151102' && rank.rank===2 && rank.desc.endsWith(token) &&
    skill?.id==='151129' && skill.rows===2 && row?.length===3 && row.every(Number.isFinite),rank.id);
  const desc=rank.desc.replace(token,()=>skill.desc.replace(/#(\d+)\[i\]%/g,(_,i)=>{
    const n=row[+i-1]*100;
    requireLink(Number.isFinite(n),rank.id);
    return n.toLocaleString('pt-BR')+'%';
  }));
  requireLink(!/#\{|#\d+\[/.test(desc),rank.id);
  return desc;
}

export function resolveKit(catalog, id, eidolon = 0, requested) {
  const {characters,character_skills:skills,character_skill_trees:nodes,character_ranks:ranks}=catalog.raw;
  const char=characters[id], upgraded=enhanced[id];
  requireLink(char && char.id===id && Number.isInteger(eidolon) && eidolon>=0 && eidolon<=6,id);
  const variant=requested ?? (upgraded?'novaflare':'standard');
  requireLink(Boolean(upgraded)===NOVAFLARE.has(id) &&
    (upgraded ? ['legacy','novaflare'].includes(variant) : variant==='standard'),id);
  const choose = kind => {
    const all=char[kind];
    requireLink(new Set(all).size===all.length && all.every(key=>key.startsWith(id) || key.startsWith('1'+id)),id);
    if (!upgraded) return all;
    const newer=upgraded[kind];
    const legacy=all.filter(i=>!newer.includes(i));
    requireLink(legacy.every(i=>i.startsWith(id)) &&
      (kind==='ranks' || newer.every(i=>all.includes(i))) && new Set(all).size===all.length,id);
    return variant==='novaflare'?newer:legacy;
  };
  const chosen=new Set(choose('skills'));
  const byNode={}, links=new Map(), extras=new Map();
  for (const nodeId of choose('skill_trees')) {
    const node=nodes[nodeId];
    requireLink(node?.id===nodeId && Number.isInteger(node.max_level) && node.max_level>0,nodeId);
    byNode[nodeId]=node;
    if (shared[nodeId]) requireLink(node.level_up_skills.length===shared[nodeId].length,nodeId);
    for (const ref of node.level_up_skills) {
      requireLink(!links.has(ref.id) && (chosen.has(ref.id) || shared[nodeId]?.includes(ref.id)),ref.id);
      links.set(ref.id,node);
      chosen.add(ref.id); // Mem compartilha as duas árvores da Recordação.
    }
  }
  const rankIds=choose('ranks');
  requireLink(rankIds.length===6 && new Set(rankIds).size===6,id);
  const kitRanks=rankIds.map((rankId,index)=>{
    const rank=ranks[rankId];
    requireLink(rank?.id===rankId && rank.rank===index+1,rankId);
    checkRankLinks(rank);
    for(const ref of rank.level_up_skills) {
      requireLink(links.has(ref.id) && Number.isInteger(ref.num) && ref.num>0,rankId+' → '+ref.id);
      if (rank.rank>eidolon) continue;
      if (!extras.has(ref.id)) extras.set(ref.id,[]);
      extras.get(ref.id).push({rank:rank.rank,num:ref.num});
    }
    const desc=resolveRankText(rank,skills);
    return desc===rank.desc?rank:{...rank,desc};
  });
  const entries=[...chosen].map(skillId=>{
    const skill=skills[skillId], node=links.get(skillId);
    requireLink(skill?.id===skillId,skillId);
    const boosts=extras.get(skillId)??[];
    const pending=!node && skill.rows>1;
    const baseLevel=node?.max_level ?? (pending?null:1);
    const level=pending?null:boosts.reduce((n,b)=>n+b.num,baseLevel);
    const row=level && skill.rows ? skill.params[level-1] : null;
    if (skill.params.length!==skill.rows || (level && skill.rows &&
        (!Array.isArray(row) || row.length!==skill.params[0]?.length || !row.every(Number.isFinite))))
      throw new Error('Linha de nível inválida '+skillId+' Nv. '+level);
    return {...skill,baseLevel,level,boosts,pending,nodeId:node?.id,row};
  });
  return {id,variant,assumed:Boolean(upgraded && requested==null),skills:entries,
    bySkill:Object.fromEntries(entries.map(skill=>[skill.id,skill])),byNode,ranks:kitRanks};
}
