import { resolveRankText } from '../js/kit-resolver.js';
import { HEADING } from './missing-data.mjs';
import { level0Tests } from './level0-tests.mjs';
import { treeTests } from './goldens.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolveCatalog, readCatalog, assertIntegrity, TABLES, LOCAL } from '../js/catalog-resolver.js';
import { ENGINE, ID, EX_MATERIAL, COUNTERS, NOVAFLARE } from '../js/engine-contract.js?v=33';
import { evaluateTeam, createDefaultTeam, buildFlags } from '../js/planner-engine.js';
import { classifyDescription, formatParameterizedDesc, highlightGameText } from '../js/text-format.js';
import { REVISION, RELEASE } from '../js/data-loader.js?v=33';
import { regressions } from './regressions.mjs';

import { verifyTexts, upstream, unique, artifacts, project, assertProjection } from './build-catalog.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read = path => readFile(path,'utf8');
assert((await read('AGENTS.md')).includes(HEADING),'Regra de relatório ausente');

assert.throws(()=>unique('{"a":{"b":1,"\\u0062":2}}','negativo'),/duplicada/);

const js = (await readdir('js')).filter(f=>f.endsWith('.js')).map(f=>'js/'+f);
const scripts = (await readdir('scripts')).filter(f=>f.endsWith('.mjs')).map(f=>'scripts/'+f);
for (const path of [...js,'sw.js',...scripts])
  execFileSync(process.execPath,['--check',path],{stdio:'inherit'});
console.log('OK node --check: '+js.length+' módulos, sw.js e '+scripts.length+' scripts');

const files = (await readdir('data')).filter(f=>f.endsWith('.json'));
for (const f of files) unique(await read('data/'+f),f);
unique(await read('manifest.webmanifest'),'manifest.webmanifest');
console.log('OK chaves únicas: '+files.length+' JSONs locais e manifest.webmanifest • negativo Unicode');

const raw=await upstream();
const local=Object.fromEntries(await Promise.all(LOCAL.map(async k=>[k,unique(await read('data/'+k+'.json'),k)])));
const expected = await artifacts(raw);
// Reproduzir uma perda do upstream que não altera a assinatura PT das descrições.
const lostIcon=structuredClone(raw);
lostIcon.character_skill_trees['1404103'].icon='';
await assert.rejects(artifacts(lostIcon),/Lacuna ou classificação sem revisão/);
console.log('OK build rejeitou ícone vazio não registrado em 1404103');
const projection = project(raw);
const actual = await read('data/catalog.json');
assertProjection(actual,projection);
assert.throws(()=>assertProjection(actual.replace(REVISION,'drift'),projection),/Drift/);
for(const [path,content] of Object.entries(expected)) assert(await read(path)===content,'Drift em '+path);
const load = async path=>JSON.parse(await read(path));
const catalog=await readCatalog(load);
console.log('OK projeção determinística e '+Object.keys(local.manifest.files).length+' hashes • negativo de drift');
for (const c of catalog.cones) {
  assert.deepEqual(c.params,raw.light_cone_ranks[c.id].params);
  assert.deepEqual(c.properties,raw.light_cone_ranks[c.id].properties);
}
for (const set of catalog.sets) assert.deepEqual(set.properties,raw.relic_sets[set.id].properties);
for(const [items,promotions] of [[catalog.characters,raw.character_promotions],[catalog.cones,raw.light_cone_promotions]]) {
  for(const item of items) for(const [key,value] of Object.entries(item.stats80)) {
    const {base,step}=promotions[item.id].values.at(-1)[key];
    assert.equal(value,base+79*step);
  }
}
console.log('OK fonte '+REVISION+' • '+TABLES.length+' tabelas PT sem chaves duplicadas');
treeTests(catalog);
const altered=structuredClone(raw);
altered.relic_sets['119'].desc[1]+='!';
assert.throws(()=>verifyTexts(altered),/Revisar texto PT 119/);
altered.relic_sets=raw.relic_sets;
altered.character_ranks['151202'].desc+='!';
assert.throws(()=>verifyTexts(altered),/Revisar texto PT Eidolons/);
assert.throws(()=>verifyTexts(raw,{}),/Revisar texto PT EX/);
altered.character_ranks=raw.character_ranks;
altered.character_skills['1141513'].desc+='!';
assert.throws(()=>verifyTexts(altered),/Revisar texto PT Habilidades/);
altered.character_skills=raw.character_skills;
altered.character_skill_trees['1404103'].desc+='!';
assert.throws(()=>verifyTexts(altered),/Revisar texto PT Rastros/);
console.log('OK assinaturas PT • 20 conjuntos, 654 ranks, habilidades, rastros e registro EX • 5 negativos');
const rules = catalog.rules;
const flags=Object.values(rules.characters).map(r=>[r.id,buildFlags(r)]);
for(const [flag,num,exclude] of [['isHpScaler',16,['1111','1410']],['isCritSupport',4,['1413','1505']]]) {
  const matching=flags.filter(([,f])=>f[flag]).map(([id])=>id);
  assert.equal(matching.length,num);
  for(const id of exclude) assert(!matching.includes(id));
  console.log('OK '+flag+' '+matching.length+' • '+matching.join(','));
}
assert(!Object.hasOwn(catalog.groups,'zzz'));
function tagsOf(items) {
  const names=new Map();
  for(const {tags,id} of items) assert.equal(new Set(tags).size,tags.length,'Tag duplicada em '+id);
  for(const item of items) for(const tag of item.tags) {
    const key=tag.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\bem\b/g,'').replace(/[^a-z0-9]/g,'');
    if(key==='danocritequipe') assert.equal(tag,'Dano CRIT em Equipe');
    if(names.has(key)) assert.equal(names.get(key),tag,'Grafias equivalentes');
    names.set(key,tag);
  }
}
const equipment=Object.values({...rules.cones,...rules.sets});
tagsOf(equipment);
assert.throws(()=>tagsOf([{tags:['Dano CRIT','dano crit']}]));
assert.equal(equipment.filter(r=>r.tags.includes('Dano CRIT em Equipe')).length,5);
console.log('OK tags canônicas • 5 equipamentos, 0 grafias concorrentes, sem zzz');
const count = x=>Object.keys(x).length;
console.log('OK identidades 1:1',Object.fromEntries(Object.entries(rules).map(([k,v])=>[k,count(v)])),
  'motor',count(ENGINE),'EX',count(EX_MATERIAL),'Novaflare',NOVAFLARE.size,'contadores',COUNTERS.size);
assert.equal(new Set(Object.values(ID)).size,count(ENGINE));
assert.equal(new Set(Object.values(catalog.signatures)).size,count(rules.signatures));
for (const [id,cone] of Object.entries(catalog.signatures))
  assert.equal(raw.characters[id].path,raw.light_cones[cone].path,id+' assinatura');
console.log('OK assinaturas 1:1 e Caminho: '+count(catalog.signatures)+'/'+count(catalog.signatures));

function verifyDispatch(source) {
  const numeric = /(?:\b\w*id\s*(?:[!=]==?|:|=)|\.(?:has|get|includes)\s*\(|\[|\bcase\s+)\s*\d{3,7}\b|(?:^|[{,])\s*\d{3,7}\s*:/im;
  assert(!numeric.test(source),'ID numérico fora do contrato');
  for (const [,id] of source.matchAll(/['"](\d{3,7})['"]/g))
    assert.fail('ID literal fora do contrato: '+id);
  for (const [,name] of source.matchAll(/\bID\.(\w+)/g))
    assert(Object.hasOwn(ID,name),'Referência órfã ID.'+name);
}
verifyDispatch(await read('js/planner-engine.js'));
verifyDispatch(await read('js/synergy-rules.js'));
const effects=await read('js/character-effects.js');
for (const [,key] of effects.matchAll(/\bID\.(\w+)/g)) assert(Object.hasOwn(ID,key),'Titular órfão '+key);
for (const [,kind,id] of effects.matchAll(/\b(skill|trace)\((\d+)\)/g)) {
  const row=raw[kind==='skill'?'character_skills':'character_skill_trees'][id];
  assert.equal(row?.id,id,'Referência órfã '+id);
}
assert.throws(()=>verifyDispatch("if (id === '9999') {}"),/fora do contrato/);
assert.throws(()=>verifyDispatch('if (s.char.id === 9999) {}'),/fora do contrato/);
assert.throws(()=>verifyDispatch('const map = {9999: 1}'),/fora do contrato/);
console.log('OK despacho sem IDs órfãos • negativos texto, número e chave 9999');

function negative(label, mutate) {
  const bad = {...catalog,rules:structuredClone(catalog.rules)};
  mutate(bad.rules);
  assert.throws(()=>assertIntegrity(bad));
  const team = createDefaultTeam();
  team.slots[0].charId='1507';
  const result = evaluateTeam({team,catalog:bad});
  assert.equal(result.state,'invalid');
  assert.equal(result.carry,null);
  assert.equal(result.slots.length,0);
  assert.equal(result.comparisonKey,null);
  console.log('OK negativo CI + runtime:',label);
}
negative('1510/1512 trocados',r=>{ r.characters['1510']=r.characters['1512']; });
negative('tag com caixa alterada',r=>{ r.characters['1501'].tag='sparxie'; });
negative('21023 com nome de 21032',r=>{ r.cones['21023'].expectedName=r.cones['21032'].expectedName; });
negative('elemento inválido',r=>{r.characters['1507'].expectedElement='Ice';});
negative('Caminho de cone inválido',r=>{r.cones['21032'].expectedPath='Knight';});
negative('família 124 adulterada',r=>{r.sets['124'].expectedSlotType='planar';});
negative('assinatura de mesmo Caminho trocada',r=>{r.signatures['1303'].cone=r.signatures['1309'].cone;});
negative('coluna fora de faixa',r=>{r.cones['23052'].columns.verse=99;});
negative('coluna de outro efeito',r=>{r.cones['23052'].columns.verse=2;});
negative('stackKey indevida',r=>{r.sets['114'].stackKey='indevida';});
const cut=structuredClone(projection.tables);
cut.light_cone_ranks['23034'].params.splice(2,1);
assert.throws(()=>resolveCatalog(cut,local),/Curva|curva/);
const badRow=structuredClone(catalog);
badRow.conesMap.get('23043').params[2].pop();
assert.equal(evaluateTeam({team:createDefaultTeam(),catalog:badRow}).state,'invalid');
for (const key of ['cone_rules','catalog']) await assert.rejects(readCatalog(p=>{
  if(p.endsWith(key+'.json')) throw new Error('download indisponível');
  return load(p);
}),/indisponível/);
assert.equal(evaluateTeam({team:createDefaultTeam(),catalog:null}).blocked,true);
assert.throws(()=>resolveCatalog(projection.tables,{...local,manifest:{...local.manifest,revision:'master'}}),/Revisão/);
assert.throws(()=>resolveCatalog(projection.tables,{...local,pros_cons_1:{}}),/pros_cons_1/);
console.log('OK falhas de JSON, curva sem S3, linha truncada e pacote misturado bloqueiam');

// Strict tag nesting even where a browser would silently repair the fragment.
const voidTags = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
function html(text,label,formatted=false) {
  const stack = [];
  const body = text.replace(/<!--[\s\S]*?-->/g,'').replace(/<(\/?)([a-z][\w-]*)\b(?:[^<>"']|"[^"]*"|'[^']*')*>/gi,
    (token,close,name)=>{
      name = name.toLowerCase();
      if(formatted) assert(['br','span'].includes(name),label+' tag '+name);
      if(close) assert.equal(stack.pop(),name,label+' fechamento '+token);
      else if(!voidTags.has(name) && !(stack.includes('svg') && token.endsWith('/>'))) stack.push(name);
      return '';
    });
  assert(!stack.length,label+' tag aberta '+stack);
  assert(!/<\/?[a-z]/i.test(body),label+' marcação incompleta');
  if(formatted) assert(!/\\n|#\d+|#\{|&lt;\/?(?:unbreak|color)|\{(?:NICKNAME|[MF]#)/i.test(body),label+' markup residual');
}
assert.throws(()=>html('<div><b>teste</div>','negativo'));
html(await read('index.html'),'index.html');
let fragments=0;
// Inspect each nested template separately. Interpolations are text positions.
function templates(src,file) {
  let i=0;
  const tick=String.fromCharCode(96);
  function expression(nested) {
    let depth=0;
    while(i<src.length) {
      const ch=src[i++];
      if(ch===tick) template();
      else if(ch==='/' && src[i]==='/') {while(i<src.length && src[i]!=='\n') i++;}
      else if(ch==='/' && src[i]==='*') i=src.indexOf('*/',i+1)+2;
      else if(ch==='"'||ch==="'") {
        let literal='';
        while(i<src.length && src[i]!==ch) {
          if(src[i]==='\\') i++;
          literal+=src[i++];
        }
        i++;
        if(/^\s*<\/?[a-z]/i.test(literal)) {html(literal,file);fragments++;}
      } else if(ch==='{') depth++;
      else if(ch==='}' && --depth<0 && nested) return;
    }
  }
  function template() {
    const start=i;
    let part='';
    while(i<src.length) {
      const ch=src[i++];
      if(ch===tick) break;
      if(ch==='\\') {part+=src[i++];continue;}
      if(ch==='$' && src[i]==='{') {i++;expression(true);part+='X';}
      else part+=ch;
    }
    if(/<\/?[a-z]/i.test(part)) {html(part,file+' @'+start);fragments++;}
  }
  expression(false);
}
for (const file of js.filter(x=>x.endsWith('-view.js'))) templates(await read(file),file);
assert(fragments>30,'Templates não percorridos');
const sw=await read('sw.js');
for(const file of [...js,...files.filter(f=>f!=='manifest.json').map(f=>'data/'+f)])
  assert(local.manifest.files[file],'Fora do manifesto '+file);
assert(sw.includes(REVISION) && sw.includes('RELEASE = '+RELEASE+';'));
for(const file of ['index.html',...js]) for(const [,v] of (await read(file)).matchAll(/\?v=(\d+)/g))
  assert.equal(+v,RELEASE,'Release '+file);
assert.equal((await read('index.html')).match(/class="nav-tab\b/g).length,4);
let outputs=0;
const incomplete=new Set();
assert.equal(classifyDescription('Dano #1[i]%',[[.5]],0,'x'),'complete');
assert.equal(classifyDescription('Dano #2[f1]%',[[.5]],0,'x'),'malformed');
assert.equal(classifyDescription('PV #5[i]%',[[.5]],0,'140709'),'malformed');
assert.equal(classifyDescription('<color=#FFF>erro',[],0,'x'),'malformed');
assert.throws(()=>html('<span>erro','negativo',true));
assert.throws(()=>html('#1[i]','negativo',true));
function checkOutput(str,id) { html(str,id,true); outputs++; }
for (const table of ['character_skills','character_skill_trees','light_cone_ranks']) {
  for (const row of Object.values(raw[table])) {
    for (let i=0;i<Math.max(row.params.length,1);i++) {
      const status=classifyDescription(row.desc,row.params,i,row.id,table);
      assert.notEqual(status,'malformed',table+' '+row.id+' nível '+(i+1));
      if(status==='source_incomplete') incomplete.add(row.id);
      checkOutput(formatParameterizedDesc(row.desc,row.params,i,row.id),row.id);
    }
  }
}
for (const key of ['characters','character_ranks','light_cones','relic_sets','relics','paths','elements']) {
  for (const item of Object.values(raw[key])) {
    const desc=key==='character_ranks'?resolveRankText(item,projection.tables.character_skills):item.desc;
    for(const text of [item.name,...[desc].flat()].filter(Boolean)) checkOutput(highlightGameText(text,item.id),item.id);
  }
}
assert.deepEqual([...incomplete].sort(),['1140710','1140711']);
console.log('OK A09 • fonte incompleta em 1140710 e 1140711, coluna 5 ausente • negativos de markup e placeholder');
console.log('OK index, '+fragments+' fragmentos, '+outputs+' saídas formatadas, 0 vazamentos, precache v'+RELEASE);
await regressions(catalog);
await level0Tests(catalog);
console.log('PASS verify-1to1');
