import { verifyFindings } from './section-zero.mjs';
import { inventory, verifyInventory, digest } from './missing-data.mjs';
import { EX_REVIEW } from '../js/ex-review.js?v=33';
import assert from 'node:assert/strict';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { TABLES, LOCAL, resolveCatalog } from '../js/catalog-resolver.js';
import { REVISION, RELEASE, CONTRACT } from '../js/data-loader.js?v=33';

const read = name => readFile(name,'utf8');
const hash = body => createHash('sha256').update(body).digest('hex');
const lock=unique(await read(new URL('./review-lock.json',import.meta.url)),'review-lock');
export function verifyTexts(raw, review=EX_REVIEW) {
  const check=(value,digest,key)=>assert.equal(hash(JSON.stringify(value)),digest,'Revisar texto PT '+key);
  for (const [id,digest] of Object.entries(lock.sets)) check(raw.relic_sets[id].desc,digest,id);
  check(Object.entries(raw.character_ranks).map(([id,v])=>[id,v.desc]),lock.ranks,'Eidolons');
  check(Object.entries(raw.character_skills).map(([id,v])=>[id,v.desc]),lock.skills,'Habilidades');
  check(Object.entries(raw.character_skill_trees).map(([id,v])=>[id,v.desc]),lock.trees,'Rastros');
  check(review,lock.ex,'EX');
}

const pack = data => JSON.stringify(data)+'\n';
const map = (rows, select) => Object.fromEntries(Object.entries(rows).map(([id,row])=>{
  assert.equal(row.id,id);
  return [id,select(row)];
}));

// Tokenize strings before parsing the document. Escaped aliases must collide too.
export function unique(text, file) {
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

export const upstream = async () => Object.fromEntries(await Promise.all(TABLES.map(async k=>[k,await remote(k)])));

function promote(table,keys) {
  return map(table,({id,values})=>{
    const last = values.at(-1);
    const stats80 = Object.fromEntries(keys.map(key=>{
      const {base,step} = last[key];
      assert(Number.isFinite(base) && Number.isFinite(step));
      return [key,base+79*step];
    }));
    return {id,stats80};
  });
}

export function project(raw) {
  verifyTexts(raw);
  const tables = {
    characters:raw.characters,
    character_promotions:promote(raw.character_promotions,['hp','atk','def','spd']),
    character_skills:map(raw.character_skills,({id,name,type,type_text,desc,params,icon})=>
      ({id,name,type,type_text,desc,params,rows:params.length,icon})),
    character_skill_trees:map(raw.character_skill_trees,({id,max_level,level_up_skills,params,name,desc,anchor,icon,levels})=>
      ({id,max_level,level_up_skills,...(params[0]?.length?{params:[params[0]]}:{}),
        ...(desc ? {name,desc,anchor,icon} : {}),
        ...(levels[0].properties.length ? {properties:levels[0].properties} : {})})),
    character_ranks:map(raw.character_ranks,({id,rank,name,desc,level_up_skills,icon})=>({id,rank,name,desc,level_up_skills,icon})),
    light_cones:raw.light_cones,
    light_cone_promotions:promote(raw.light_cone_promotions,['hp','atk','def']),
    light_cone_ranks:raw.light_cone_ranks,
    relics:map(raw.relics,({id,name,type,set_id,rarity,icon})=>({id,name,type,set_id,rarity,icon})),
    // Só esta revisão PT. Campos estruturados continuam em properties.
    relic_sets:map(raw.relic_sets,row=>({...row,
      numbers:(row.desc.at(-1).match(/\d+(?:[.,]\d+)?/g)??[]).map(n=>Number(n.replace(',','.')))
    })),
    paths:raw.paths,elements:raw.elements,
    items:map(Object.fromEntries(Object.entries(raw.items).filter(([,x])=>x.sub_type==='AvatarExRankMaterial')),
      ({id,name,sub_type,icon,desc})=>({id,name,sub_type,icon,desc}))
  };
  return {revision:REVISION,contract:CONTRACT,release:RELEASE,tables};
}

export function assertProjection(actual,expected) {
  assert(hash(actual)===hash(pack(expected)),'Drift na projeção gerada');
}

export async function artifacts(raw) {
  const projection = project(raw);
  const contents = pack(projection);
  const paths = ['index.html','manifest.webmanifest','assets/icon.svg'];
  for(const dir of ['css','js']) {
    for(const name of (await readdir(dir)).sort()) if(name.endsWith('.'+dir)) paths.push(dir+'/'+name);
  }
  const local = {};
  for(const k of LOCAL.filter(k=>k!=='manifest')) {
    const file = 'data/'+k+'.json';
    paths.push(file);
    local[k] = unique(await read(file),file);
  }
  assert.deepEqual(Object.keys(local.relic_rules.sets),Object.keys(lock.sets),'Conjunto sem revisão PT');
  const files = {};
  for (const name of paths) files[name] = hash(await readFile(name));
  files['data/catalog.json'] = hash(contents);
  const manifest = {appName:'Honkai Deck',catalogVersion:'4.7.0',source:'Mar-7th/StarRailRes',
    language:'pt',revision:REVISION,contract:CONTRACT,release:RELEASE,files};
  const catalog=resolveCatalog(projection.tables,{...local,manifest});
  const report=inventory(catalog,raw);
  verifyInventory(report,lock);
  verifyFindings(report);
  const reviewed=Object.entries(catalog.rules).map(([kind,rows])=>[kind,
    Object.entries(rows).map(([id,r])=>[id,r.auditStatus,r.mechanics])]);
  assert.equal(digest(reviewed),lock.mechanics,'Classificação alterada sem revisão dos valores');
  // Uma linha por grupo de IDs, sem repetir a indentação de cada tag.
  const missing=JSON.stringify(report,null,2).replace(/\[\n(?: +"[^"\n]*",?\n)+ +\]/g,
    group=>JSON.stringify(JSON.parse(group)))+'\n';
  files['data/missing-report.json']=hash(missing);
  const manifestText = JSON.stringify(manifest,null,2)+'\n';
  const sw = (await read('sw.js')).replace(/^const MANIFEST_HASH = '[^']*';/m,
    "const MANIFEST_HASH = '"+hash(manifestText)+"';");
  assert(sw.includes(hash(manifestText)));
  return {'data/catalog.json':contents,'data/missing-report.json':missing,'data/manifest.json':manifestText,'sw.js':sw};
}

if (resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  process.chdir(fileURLToPath(new URL('../',import.meta.url)));
  const generated=await artifacts(await upstream());
  for(const [path,body] of Object.entries(generated)) {
    if(process.argv.includes('--check')) assert(await read(path)===body,'Drift em '+path);
    else await writeFile(path,body);
    console.log(path,Buffer.byteLength(body),'bytes',hash(body));
  }
}
