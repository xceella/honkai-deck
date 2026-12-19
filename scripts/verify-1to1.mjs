import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolveCatalog, readCatalog, assertIntegrity, TABLES, LOCAL } from '../js/catalog-resolver.js';
import { ENGINE, ID, EX_MATERIAL, COUNTERS, NOVAFLARE } from '../js/engine-contract.js?v=28';
import { evaluateTeam, createDefaultTeam } from '../js/planner-engine.js';
import { formatParameterizedDesc, highlightGameText } from '../js/text-format.js';
import { REVISION, RELEASE } from '../js/data-loader.js?v=28';
import { regressions } from './regressions.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read = path => readFile(path,'utf8');

// Tokenize strings before parsing the document. Escaped aliases must collide too.
function unique(text, file) {
  const stack = [];
  for (const match of text.matchAll(/"(?:\\.|[^"\\])*"|[{}]/g)) {
    const token = match[0];
    if (token === '{') stack.push(new Set());
    else if (token === '}') stack.pop();
    else if (/^\s*:/.test(text.slice(match.index+token.length))) {
      const key = JSON.parse(token);
      assert(!stack.at(-1).has(key),file + ' chave duplicada: ' + key);
      stack.at(-1).add(key);
    }
  }
  return JSON.parse(text);
}
assert.throws(()=>unique('{"a":{"b":1,"\\u0062":2}}','negativo'),/duplicada/);

const js = (await readdir('js')).filter(f=>f.endsWith('.js')).map(f=>'js/'+f);
for (const path of [...js,'sw.js','scripts/verify-1to1.mjs','scripts/regressions.mjs'])
  execFileSync(process.execPath,['--check',path],{stdio:'inherit'});
console.log('OK node --check: '+js.length+' módulos, sw.js e 2 scripts');

const files = (await readdir('data')).filter(f=>f.endsWith('.json'));
for (const f of files) unique(await read('data/'+f),f);
unique(await read('manifest.webmanifest'),'manifest.webmanifest');
console.log('OK chaves únicas: '+files.length+' JSONs locais e manifest.webmanifest • negativo Unicode');

async function remote(key) {
  if (process.env.SR_FIXTURE_DIR && !process.env.CI)
    return unique(await read(process.env.SR_FIXTURE_DIR+'/'+key+'.json'),key);
  let error;
  for (const base of ['https://raw.githubusercontent.com/Mar-7th/StarRailRes/'+REVISION,
    'https://cdn.jsdelivr.net/gh/Mar-7th/StarRailRes@'+REVISION]) {
    let text;
    try {
      const response = await fetch(base+'/index_new/pt/'+key+'.json',{signal:AbortSignal.timeout(30000)});
      if (!response.ok) throw new Error(key+' HTTP '+response.status);
      text = await response.text();
    } catch (err) { error = err; continue; }
    return unique(text,key);
  }
  throw error;
}
const raw = Object.fromEntries(await Promise.all(TABLES.map(async k=>[k,await remote(k)])));
const local = Object.fromEntries(await Promise.all(LOCAL.map(async k=>[k,unique(await read('data/'+k+'.json'),k)])));
const catalog = resolveCatalog(raw,local);
console.log('OK fonte '+REVISION+' • '+TABLES.length+' tabelas PT sem chaves duplicadas');
const rules = catalog.rules;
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
negative('S3 ausente',r=>{r.cones['21015'].teamEffects[0].values.splice(2,1);});
const source = p=>raw[p.split('/').pop().split('.')[0]];
const rulesFile = p=>local[p.split('/').pop().split('.')[0]];
const failure = async () => {throw new Error('download indisponível');};
await assert.rejects(readCatalog(source,failure),/indisponível/);
await assert.rejects(readCatalog(failure,rulesFile),/indisponível/);
assert.equal(evaluateTeam({team:createDefaultTeam(),catalog:null}).blocked,true);
assert.throws(()=>resolveCatalog(raw,{...local,manifest:{...local.manifest,revision:'master'}}),/Revisão/);
assert.throws(()=>resolveCatalog(raw,{...local,pros_cons_1:{}}),/pros_cons_1/);
console.log('OK falhas de JSON local, StarRailRes, pacote ausente ou misturado bloqueiam');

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
  if(formatted) assert(!/\\n|#\d+|&lt;\/?(?:unbreak|color)|\{(?:NICKNAME|[MF]#)/i.test(body),label+' markup residual');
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
for (const file of js) assert(sw.includes('./'+file+'?v='+RELEASE),'Fora do precache '+file);
for (const f of files) assert(sw.includes('./data/'+f+'?v='+RELEASE),'Fora do precache '+f);
assert(sw.includes(REVISION) && sw.includes('honkai-deck-v'+RELEASE));
assert.equal((await read('index.html')).match(/class="nav-tab\b/g).length,4);
let outputs=0;
function checkOutput(str,id) { html(str,id,true); outputs++; }
for (const table of ['character_skills','character_skill_trees','light_cone_ranks']) {
  for (const row of Object.values(raw[table])) {
    for (let i=0;i<Math.max(row.params.length,1);i++)
      checkOutput(formatParameterizedDesc(row.desc,row.params,i,row.id),row.id);
  }
}
for (const key of ['characters','character_ranks','light_cones','relic_sets','relics','paths','elements']) {
  for (const item of Object.values(raw[key])) {
    for(const text of [item.name,...[item.desc].flat()].filter(Boolean)) checkOutput(highlightGameText(text,item.id),item.id);
  }
}
console.log('OK index, '+fragments+' fragmentos, '+outputs+' saídas formatadas, 0 vazamentos, precache v'+RELEASE);
await regressions(catalog);
console.log('PASS verify-1to1');
