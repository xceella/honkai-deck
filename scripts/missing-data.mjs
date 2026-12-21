import { createHash } from 'node:crypto';
import { resolveKit } from '../js/kit-resolver.js';
import { EX_MATERIAL, NOVAFLARE } from '../js/engine-contract.js';
import { mechanicsOf, TAGS } from '../js/mechanics-schema.js';
import { EX_REVIEW, exOrigin } from '../js/ex-review.js';

export const HEADING='0. DADOS FALTANTES PARA CONFERÊNCIA DO USUÁRIO';
export const variants=id=>NOVAFLARE.has(id)?['novaflare','legacy']:['standard'];
export const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const empty=value=>value==null || String(value).trim()==='';
const fields={
  characters:'name tag path element icon preview portrait max_sp skills ranks skill_trees',
  character_skills:'name type type_text desc icon',
  character_ranks:'name rank desc icon',
  light_cones:'name path desc icon preview portrait',light_cone_ranks:'skill desc params',
  relics:'name type set_id icon',relic_sets:'name desc icon',
  elements:'name desc icon',paths:'name desc icon icon_middle icon_small',
  items:'name icon desc sub_type'
};

// O conjunto de caminhos foi conferido na árvore Git completa do SHA pinado.
// Qualquer mudança obriga a conferir de novo, inclusive caminhos não vazios.
export function iconPaths(raw) {
  return [...new Set([...Object.keys(fields).filter(t=>t!=='light_cone_ranks'),'character_skill_trees'].flatMap(table=>
    Object.values(raw[table]).filter(v=>table!=='items'||v.sub_type==='AvatarExRankMaterial')
      .map(v=>v.icon)))].sort();
}

const add=(section,key,id)=>{
  const list=section[key]??=[];
  if(!list.includes(id)) list.push(id);
};

export function detectFields(t,gaps,structural) {
  for(const [table,keys] of Object.entries(fields)) for(const row of Object.values(t[table])) {
    const {id}=row;
    for(const key of keys.split(' ')) if(empty(row[key]) || (key==='desc' && [row[key]].flat().some(empty))) {
      const optional=table==='character_skills' && key==='type_text' && row.type==='MazeNormal';
      add(optional?structural:gaps,table+'.'+key,id);
    }
  }
}

export function inventory(catalog,raw) {
  const t=catalog.raw, gaps={}, structural={}, local={}, pendingTags={};
  detectFields(t,gaps,structural);
  for(const r of Object.values(raw.character_ranks)) if(r.desc?.includes('#{'))
    add(gaps,'character_ranks.referênciaExterna',r.id);
  for(const [id,node] of Object.entries(raw.character_skill_trees)) {
    const projected=t.character_skill_trees[id];
    const main=/^Point0[678]$/.test(node.anchor);
    const mode=node.level_up_skills.length?'vínculo':node.levels[0].properties.length?'propriedade':null;
    for(const field of ['name','desc','icon','anchor']) {
      if(empty(node[field]) || ((node.desc || main) && empty(projected?.[field]))) {
        const expected=!main && mode && ['name','desc'].includes(field);
        add(expected?structural:gaps,'character_skill_trees.'+field+(expected?' • '+mode:''),id);
      }
    }
    if(mode==='propriedade' && !projected?.properties?.length) add(gaps,'character_skill_trees.properties',id);
  }
  for(const table of ['character_skills','character_skill_trees','light_cone_ranks','character_ranks','relic_sets']) {
    for(const row of Object.values(t[table])) for(const desc of [row.desc].flat()) {
      for(const [,col] of String(desc).matchAll(/#(\d+)\[/g)) {
        const rows=row.params?.length?row.params:[[]];
        if(rows.some(values=>!Number.isFinite(values[+col-1]))) add(gaps,table+'.params #'+col,row.id);
      }
    }
  }
  for(const id of Object.keys(t.characters)) for(const v of variants(id)) {
    const kit=resolveKit(catalog,id,0,v);
    for(const sk of kit.skills) if(sk.pending) add(gaps,'character_skills.semNó',sk.id);
    if(Object.values(kit.byNode).filter(n=>/^Point0[678]$/.test(n.anchor)).length!==3)
      add(gaps,'character_skill_trees.rastrosPrincipais',id+' '+v);
  }
  for(const [id,material] of Object.entries(EX_MATERIAL)) {
    if(!t.items[material]) add(gaps,'items.materialEX',material);
    if(!Object.values(raw.character_ranks).some(r=>r.is_ex && r.avatar_id===id)) add(gaps,'character_ranks.semTabelaEX',id);
    const review=EX_REVIEW.effects[id];
    exOrigin(review);
    if(review.sourceType!=='in_game_verified' || empty(review.text)) add(local,'EX.semTranscriçãoDoJogo',id);
  }
  for(const id of Object.keys(catalog.rules.characters)) if(!catalog.signatures[id]) add(local,'semVínculoDeAssinatura',id);
  // Agrupar conjuntos de tags idênticos sem perder nenhum par entidade × tag.
  for(const [kind,ids] of Object.entries({characters:Object.keys(catalog.rules.characters),
    cones:Object.keys(t.light_cones),sets:Object.keys(t.relic_sets)})) {
    const groups=new Map();
    for(const id of ids) {
      const m=mechanicsOf(catalog.rules[kind][id]);
      if(m.auditStatus==='catalog_only') add(local,kind+'.catalog_only',id);
      const missing=m.unreviewed;
      if(!missing.length) continue;
      const key=missing.join(',');
      if(!groups.has(key)) groups.set(key,{tags:missing.length===TAGS.length?'*':missing,ids:[]});
      groups.get(key).ids.push(id);
    }
    pendingTags[kind]=[...groups.values()];
  }
  const icons=iconPaths(raw);
  return {heading:HEADING,revision:catalog.manifest.revision,gaps,structural,local,
    iconIndex:{count:icons.length,sha256:digest(icons)},allTags:TAGS,pendingTags};
}

// Este hash NUNCA é regravado pelo build. O relatório legível é versionado ao lado do manifesto.
export function verifyInventory(report,lock) {
  const actual=digest(report);
  if(actual!==lock.inventory) throw Error('Lacuna ou classificação sem revisão. Confira o inventário antes de alterar o lock.\n'+
    JSON.stringify(report.gaps)+'\n'+actual);
}
