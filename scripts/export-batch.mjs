import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveKit } from '../js/kit-resolver.js';
import { EX_MATERIAL } from '../js/engine-contract.js';
import { EX_REVIEW, exOrigin } from '../js/ex-review.js';
import { cleanGameMarkup, formatParameterizedDesc } from '../js/text-format.js';
import { mechanicsOf } from '../js/mechanics-schema.js';
import { findings } from './section-zero.mjs';
import { HEADING, variants } from './missing-data.mjs';
import { localCatalog, readJSON, scan } from './scan-mechanics.mjs';

const pt=new Intl.Collator('pt-BR',{sensitivity:'base',numeric:true});
export function batches(catalog) {
  const ids=Object.keys(catalog.rules.characters);
  const name=id=>catalog.charsMap.get(id).displayName;
  ids.sort((a,b)=>pt.compare(name(a),name(b)) || Number(a)-Number(b));
  return Array.from({length:Math.ceil(ids.length/5)},(_,i)=>ids.slice(5*i,5*i+5));
}
const plain=(text,id)=>cleanGameMarkup(text,id).replace(/\s+/g,' ').trim();
function describe(row,id,level=1) {
  if(!row.desc) return 'Descrição ausente na fonte';
  if(level==null) return 'Nível sem vínculo. Curvas sem atribuição a Eidolons • '+
    row.params.map((_,i)=>'Linha '+(i+1)+' — '+describe(row,id,i+1)).join(' / ');
  return formatParameterizedDesc(row.desc,row.params,level-1,id,true)
    .replace(/<br>/g,' ').replace(/<[^>]+>/g,'').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
}
function missingFor(report,record,appendix) {
  const {id,kits,cone}=record;
  const relevant=new Set([id,cone?.id,EX_MATERIAL[id]]);
  for(const kit of kits) for(const entry of [...kit.skills,...kit.ranks,...Object.values(kit.byNode)]) relevant.add(entry.id);
  const notes=[];
  for(const [group,section] of [['Fonte',report.gaps],['Curadoria',report.local],['Estrutural',report.structural]]) {
    for(const [key,values] of Object.entries(section)) {
      const found=values.filter(x=>relevant.has(x));
      if(found.length) notes.push('- '+group+' • '+key+' • '+found.join(', '));
    }
  }
  for(const row of findings) {
    const ids=row.ids.filter(id=>relevant.has(id));
    if(ids.length) notes.push('- ['+row.field+' • '+ids.join(', ')+']('+row.url+') — '+row.result);
  }
  for(const [item,rule] of [[id,record.rule],[cone?.id,record.coneRule]]) {
    if(!item) continue;
    const pending=mechanicsOf(rule).unreviewed;
    if(pending.length) {
      notes.push('- ['+item+'] '+pending.length+' tags sem classificação no apêndice.');
      appendix.push('- ['+item+'] '+pending.join(', '));
    }
  }
  return notes.length?notes:['- Sem lacunas registradas.'];
}

export function markdown(catalog,report,ids,title) {
  const records=ids.map(id=>{
    const coneId=catalog.signatures[id];
    return {id,char:catalog.charsMap.get(id),rule:catalog.rules.characters[id],
      kits:variants(id).map(v=>resolveKit(catalog,id,0,v)),
      cone:catalog.conesMap.get(coneId),coneRule:catalog.rules.cones[coneId]};
  });
  const appendix=[];
  const output=['# '+HEADING,'','O revisor confere os links e documenta divergências. Uma extração PT não substitui uma captura do cliente.','','Um traço no texto marca parâmetro ausente. As listas estruturais identificam os nós de vínculo ou propriedade.',''];
  for(const record of records) output.push('## ['+record.id+'] '+record.char.displayName,'',...missingFor(report,record,appendix),'');
  output.push('# '+title,'','StarRailRes PT • '+report.revision+' • v'+catalog.manifest.release,'');
  const {entities}=scan(catalog);
  for(const {id,char,rule,kits,cone} of records) {
    const {paths,elements}=catalog.raw;
    const entity=entities['characters:'+id];
    const label='['+id+'] '+char.displayName;
    const stats=Object.entries(char.stats80).map(([k,v])=>k+' '+Number(v.toFixed(8)).toLocaleString('pt-BR',{maximumFractionDigits:8})).join(' • ');
    output.push('## '+label+' · '+rule.auditStatus,'',paths[char.path].name+' • '+elements[char.element].name+
      ' • max_sp '+(char.max_sp??'ausente')+' • Energia resolvida '+char.maxSp,
      '','Nv. 80 • '+stats,'','Assinatura • '+(cone?'['+cone.id+'] '+cone.name+' · '+entities['cones:'+cone.id].auditStatus:'sem vínculo revisado'),
      '','Sugestões lexicais para conferir • '+([...new Set(entity.occurrences.map(m=>m.tag))].join(', ')||'nenhuma ocorrência'),'');
    for(const kit of kits) {
      const versions=[kit,...[3,5].map(e=>resolveKit(catalog,id,e,kit.variant))];
      output.push('### Kit '+kit.variant,'','#### Habilidades','');
      for(const sk of kit.skills) {
        output.push('- ['+sk.id+'] **'+(plain(sk.name,id)||'Nome ausente')+'** · '+sk.type);
        const lines=new Map();
        for(const [i,version] of versions.entries()) {
          const {level}=version.bySkill[sk.id];
          if(!lines.has(level)) lines.set(level,[]);
          lines.get(level).push(['E0','E3','E5'][i]);
        }
        for(const [level,es] of lines) output.push('  - '+es.join('/')+' • Nv. '+(level??'pendente')+' • '+describe(sk,id,level));
      }
      output.push('','#### Rastros principais','');
      for(const r of Object.values(kit.byNode).filter(x=>/^Point0[678]$/.test(x.anchor)))
        output.push('- ['+r.id+'] **'+plain(r.name,id)+'** • '+describe(r,id));
      output.push('','#### Eidolons','');
      for(const rank of kit.ranks) output.push('- E'+rank.rank+' ['+rank.id+'] **'+plain(rank.name,id)+'** • '+plain(rank.desc,id));
      output.push('');
    }
    if(EX_MATERIAL[id]) {
      const mat=catalog.raw.items[EX_MATERIAL[id]], review=EX_REVIEW.effects[id];
      output.push('### EX independente ['+mat.id+'] '+mat.name,'',
        mat.desc||'Sem descrição em items.json e sem tabela EX de ranks.','',
        exOrigin(review)+' • '+review.text,'','[Fonte da síntese]('+review.source+')','');
    }
  }
  if(appendix.length) output.push('## Apêndice • tags sem classificação','',...appendix,'');
  return output.join('\n');
}

export async function run(args) {
  const catalog=await localCatalog();
  const index=batches(catalog);
  if(args[0]==='--list' && args.length===1) return index.map((batch,i)=>
    'Lote '+(i+1)+' • '+batch.map(id=>'['+id+'] '+catalog.charsMap.get(id).displayName+
      ' ('+catalog.rules.characters[id].auditStatus+')').join(' | ')).join('\n');
  const numbered=args[0]==='--batch';
  const ids=numbered?(args.length===2 && /^[1-9]\d*$/.test(args[1])?index[Number(args[1])-1]:null):
    (args[0]==='--ids'?args.slice(1):args).flatMap(arg=>arg.split(','));
  if(!ids?.length || ids.length>5 || ids.length!==new Set(ids).size ||
    !ids.every(id=>Object.hasOwn(catalog.rules.characters,id))) throw Error('Escolha --list, --batch 1–19 ou de 1 a 5 IDs distintos');
  const report=await readJSON('data/missing-report.json',catalog.manifest.files['data/missing-report.json']);
  if(report.revision!==catalog.manifest.revision) throw Error('Relatório incompatível');
  return markdown(catalog,report,ids,numbered?'Lote '+args[1]:'Seleção por ID');
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  console.log(await run(process.argv.slice(2)));
