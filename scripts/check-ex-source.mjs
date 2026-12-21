// Conferência independente, opcional e sem escrita. O app não consulta este repositório.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { EX_REVIEW } from '../js/ex-review.js';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { EX_MATERIAL } from '../js/engine-contract.js';
const sha='252855699b4c177e7b249cfd92e57781ec455a67';
const evidence=[
  ['1204',10012045,'6698854740950172452',[1,2.4,6,12,4,20],'031b7b49fbd972ac1670dc5058c57d86509b142fa8eefbb046d184848f9a2458'],
  ['1213',10012136,'12681617656812807847',[5,5,1,2.4,1,3],'7e9bbcd963377550e879ba228c322ca1d2989e5cb8e2662ba62fc8427b2aaf27'],
  ['1308',10013087,'4970627269009696231',[3,1,1,0.8],'aac2f7ae9b51b7ee4d19c406d40a23324d89f0a2fc04ff6530f132a1259e92e0']
];
async function remote(file) {
  const r=await fetch('https://raw.githubusercontent.com/DimbreathBot/TurnBasedGameData/'+sha+'/'+file+'.json',
    {signal:AbortSignal.timeout(90000)});
  assert(r.ok,file+' HTTP '+r.status);
  // As chaves do TextMap são strings e os hashes dos status excedem MAX_SAFE_INTEGER.
  return r.text();
}
async function get(file) {
  const dir=process.env.TURN_BASED_DATA_DIR;
  const body=dir?await readFile(join(dir,file+'.json'),'utf8'):await remote(file);
  return JSON.parse(file.startsWith('TextMap/')?body:body.replace(/"Hash":\s*(\d+)/g,'"Hash":"$1"'));
}
const [config,statuses,pt]=await Promise.all(['ExcelOutput/AvatarExRankConfig',
  'ExcelOutput/AvatarStatusConfig','TextMap/TextMapPT'].map(get));
assert.equal(EX_REVIEW.extraction,sha);
assert.deepEqual(evidence.map(e=>e[0]),Object.keys(EX_MATERIAL));
for(const [id,status,key,values,digest] of evidence) {
  const configRows=config.filter(r=>String(r.ACCJKGEKHKP)===id);
  assert.equal(configRows.length,1);
  const [row]=configRows;
  assert.equal(row.PHFMCACHFIJ,Number(id+'01'));
  assert.equal(String(row.PKBNJLOLPBM.ItemID),EX_MATERIAL[id]);
  assert.equal(row.NMAHGFAPENI,'AvatarExRankDesc_'+id+'01');
  assert.deepEqual(row.NNACKOBKFGE.map(x=>x.Value),values);
  const summary=statuses.find(r=>r.StatusID===status);
  assert(summary.StatusIconPath.includes(id) && pt[summary.StatusDesc.Hash]);
  // Associação textual revisada por conteúdo e parâmetros, sem supor que o alias é uma chave PT.
  const text=pt[key];
  assert.equal(createHash('sha256').update(text).digest('hex'),digest);
  const e=EX_REVIEW.effects[id];
  assert.equal(e.ptKey,key);
  assert.equal(e.sourceType,'external_summary');
  if(id==='1204') assert.deepEqual([1,e.damage/100,e.skill,e.ultimate,e.turns,e.cap],values);
  if(id==='1213') {
    assert.deepEqual([e.cost,e.total/100,e.gain,e.damage/100,e.cap,e.turns],values);
    assert(text.includes(e.hits+' golpes') && text.includes('por '+e.turns+' rodadas'));
  }
  if(id==='1308') {
    assert.deepEqual([e.area/100,e.gain,e.limit,e.bounce/100],values);
    assert(text.includes(e.hits+' instâncias') && text.includes('Nó Rubro'));
  }
  const tokens=[...text.matchAll(/#(\d+)\[/g)];
  assert(tokens.length && tokens.every(([,i])=>Number.isFinite(values[i-1])));
  console.log(id,row.NMAHGFAPENI,key,'PT',text.length,'caracteres • status',status,'• vetor',values.join(' / '));
}
console.log('PASS conferência complementar',sha);

// Também conferir as linhas auxiliares sem descrição no catálogo PT e EN.
const hidden=[[131714,15,'Skill31'],[131715,15,'Skill32'],[131716,15,'Skill33'],
  [131717,15,'Skill34'],[150110,10,'Skill12'],[150709,15,'Skill21'],[150909,10,'Skill21']];
let count=0;
for(const table of ['AvatarSkillConfig','AvatarSkillConfigLD']) {
  const rows=await get('ExcelOutput/'+table);
  for(const [id,max,trigger] of hidden.filter(([id])=>(id===150909)===table.endsWith('LD'))) {
    const group=rows.filter(r=>r.SkillID===id);
    assert.deepEqual(group.map(r=>r.Level).sort((a,b)=>a-b),Array.from({length:max},(_,i)=>i+1));
    assert(group.every(r=>r.HideInUI===true && !r.SkillDesc && r.MaxLevel===max && r.SkillTriggerKey===trigger),String(id));
    count+=group.length;
  }
}
console.log('PASS',hidden.length,'habilidades ocultas em',count,'linhas de nível');
