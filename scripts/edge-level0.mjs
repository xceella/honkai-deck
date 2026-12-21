// Teste local opcional. Requer Edge, playwright-core e a base v32 no Git.
// PLAYWRIGHT_CORE aponta para o index.mjs do pacote se instalado fora do checkout.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { lineups, expected, slot, team } from './lineups.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const {chromium}=await import(process.env.PLAYWRIGHT_CORE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_CORE)).href : 'playwright-core');
const old=process.env.EDGE_BASE_SHA||'eae044550c4df46d4739e98c34c7ff025606357b';
let stage='old', faults=0;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  if(!/^(?:(?:data|css|js|assets)\/)?[\w-]+\.[\w]+$/.test(path)) return res.writeHead(404).end();
  try {
    const prev=stage==='old';
    if(stage==='cut' && path==='data/catalog.json') {
      faults++;
      return res.writeHead(503).end('interrompido');
    }
    const buffer=prev ? execFileSync('git',['show',old+':'+path],{maxBuffer:4*1024*1024,stdio:['ignore','pipe','ignore']}) : await readFile(path);
    res.setHeader('Content-Type',mime[extname(path)]);
    res.setHeader('Cache-Control','no-store');
    if(stage==='corrupt' && path==='data/cone_rules.json') {
      faults++;
      return res.end('{}');
    }
    res.end(buffer);
  } catch {res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
let browser;
try {
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{channel:'msedge'}),headless:true});
  console.log('Edge',browser.version());
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  const errors=[];
  let remote=0;
  ctx.on('page',p=>p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);}));
  await ctx.route('https://**/*',route=>{
    const url=route.request().url();
    if(url.includes('/index_new/pt/')) remote++;
    return route.abort();
  });
  const key='honkai_deck_account_v1';
  await ctx.addInitScript(({k,url})=>{
    if(!location.href.startsWith(url)) return;
    if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({legacy:{keep:true},
      teams:[{id:'qa',name:'QA',carrySlot:0,teamMode:'hypercarry',slots:[{charId:'1507',eidolon:0,stats:{spd:129}},{},{},{}]}]}));
  },{k:key,url});
  let page=await ctx.newPage();
  page.setDefaultTimeout(12000);
  await page.goto(url);
  await page.waitForSelector('.p-state');
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await page.reload();
  await page.waitForSelector('.p-state');
  const check = async release=>{
    assert(await page.evaluate(v=>!!navigator.serviceWorker.controller &&
      !!document.querySelector('script[src$="app.js?v='+v+'"]'),release));
    assert.equal(await page.locator('.nav-tab').count(),4);
    assert.equal(await page.locator('#btn-pin-baseline').isDisabled(),false);
    assert(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).legacy.keep,key));
  };
  await check(32);
  for(const failure of ['cut','corrupt','good']) {
    stage=failure;
    const before=faults;
    const state=await page.evaluate(async ()=>{
      const r=await navigator.serviceWorker.ready;
      const changed=new Promise(resolve=>{
        r.addEventListener('updatefound',()=>{
          const w=r.installing;
          w.addEventListener('statechange',()=>{if(['installed','redundant'].includes(w.state))resolve(w.state);});
        },{once:true});
      });
      await r.update();
      return Promise.race([changed,new Promise(r=>setTimeout(()=>r('timeout'),15000))]);
    });
    assert.equal(state,stage==='good'?'installed':'redundant',stage);
    if(stage==='good')break;
    assert(faults>before);
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector('.p-state');
    await check(32);
    console.log('OK',failure==='cut'?'HTTP 503 em catalog.json':'HTTP 200 corrompido em cone_rules.json','• v32 íntegra offline e conta preservada');
    await ctx.setOffline(false);
  }
  const count=remote;
  await page.close();
  page=await ctx.newPage();
  page.setDefaultTimeout(12000);
  await ctx.setOffline(true);
  await page.goto(url);
  await page.waitForSelector('.p-state');
  await check(33);
  console.log('OK atualização completa v33 offline');
  const open=async (name,id)=>{
    await page.locator('[data-tab="roster"]').click();
    await page.locator('#roster-search-input').fill(name);
    await page.locator('[data-char-id="'+id+'"]').click();
    await page.locator('#detail-drawer.is-open').waitFor();
  };
  const close=()=>page.locator('#btn-close-drawer').click();
  for(const [name,id] of [['Jing Yuan','1204'],['Embebidor','1213'],['Acheron','1308']]) {
    await open(name,id);
    await page.locator('[data-e-tab="EX"]').click();
    assert(await page.locator('[data-e-tab="EX"] img').getAttribute('src').then(src=>src.endsWith('/13'+id+'.png')));
    assert.match(await page.locator('#drawer-body').innerText(),/Eidolon do Destino/);
    await page.locator('#btn-toggle-char-owned').click();
    await page.locator('#btn-owned-ex').click();
    await page.locator('[data-set-e="2"]').click();
    await close();
  }
  await open('Aha','1511');
  await page.locator('[data-e-tab="2"]').click();
  const rankText=await page.locator('.eidolon-detail').innerText();
  assert.match(rankText,/10%[\s\S]*20%[\s\S]*60%/);
  assert.doesNotMatch(rankText,/#\{/);
  await close();
  await open('Cyrene','1415');
  assert.equal(await page.locator('[data-e-tab="EX"]').count(),0);
  await page.locator('#btn-toggle-char-owned').click();
  for(const [e,level] of [[0,6],[3,7]]) {
    await page.locator('[data-set-e="'+e+'"]').click();
    await page.locator('.e-tab-ode').click();
    await page.locator('[data-select-ode][title*="Criação"]').click();
    assert.equal(await page.locator('[data-kit-skill="1141513"]').getAttribute('data-level'),String(level));
    assert.match(await page.locator('.ode-scroll-desc').innerText(),e===3?/E3 \+1[\s\S]*17,6%/:/16%/);
  }
  await close();
  await open('Castorice','1407');
  const tabs=page.locator('[data-skill-tab]');
  const missing=[];
  for(let i=0;i<await tabs.count();i++) {
    await tabs.nth(i).click();
    const badge=page.locator('[data-kit-skill]');
    const id=await badge.getAttribute('data-kit-skill');
    if(['1140710','1140711'].includes(id)) {
      const desc=await page.locator('#drawer-body').innerText();
      assert.match(desc,/limiar ausente na fonte[\s\S]*25% dos PV máximos/);
      assert.doesNotMatch(desc,/#5\[i\]/);
      missing.push(id);
    }
  }
  assert.deepEqual(missing.sort(),['1140710','1140711']);
  await close();
  console.log('OK Elenco • 2 limiares incompletos sinalizados em Castorice');
  await open('Kafka','1005');
  assert.match(await page.locator('[data-kit-skill]').getAttribute('data-kit-skill'),/^11005/);
  await page.locator('#roster-variant').selectOption('legacy');
  assert.match(await page.locator('[data-kit-skill]').getAttribute('data-kit-skill'),/^1005/);
  await close();
  console.log('OK Elenco • 3 EX com ícones, Cyrene Nv. 6/7 e Kafka aprimorada/original');
  await page.locator('[data-tab="planner"]').click();
  await page.locator('[data-open-char-picker="0"]').first().click();
  await page.locator('[data-pick-char="1308"]').click();
  const ex=page.locator('[data-scenario="exEidolon"]');
  assert(await ex.isChecked());
  await ex.uncheck();
  assert.equal(await page.locator('[data-slot-eidolon="0"]').inputValue(),'2');
  assert(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).characters['1308'].exEidolon,key));
  console.log('OK Bancada • herança, EX desligado preserva posse e E2');
  const teams=Object.entries(lineups()).map(([id,t])=>({...t,id,name:id}));
  const invalid=[
    team(slot('1404'),slot('1303'),slot('1303')),
    team(slot('1404'),slot('1313'),slot('1403'),slot('1409'),slot('1309')),
    team(slot('1404',{attackType:'follow'}),slot('1309')),
    team(slot('1404',{hasSummon:true}),slot('1313',{eidolon:1})),
    team(slot('1507',{field:false,attackType:'skill'})),
    team(slot('1507',{field:false,attackType:'follow'})),
    team(slot('1512',{field:true,birds:3,vibes:0,robinTarget:-1})),
    team(slot('1512',{field:false,birds:1,vibes:30,robinTarget:-1})),
    team(slot('1308',{exEidolon:true,exProc:true,attackType:'ult'}))
  ].map((t,i)=>({...t,id:'bad'+i,name:'Auditoria '+i}));
  const single={...team(slot('1308',{attackType:'ult'})),id:'solo',name:'Solo'};
  const notices={...team(slot('1404'),slot('1414',{coneId:'23051',gear:{23051:{state:'on'}}}),slot('1313',{eidolon:1}),
    slot('1512',{field:true,birds:3,vibes:30,robinTarget:0,coneId:'23063',gear:{23063:{state:'on'}}})),id:'notices',name:'Avisos'};
  const all=[...teams,...invalid,single,notices];
  await page.locator('#btn-open-sync').click();
  await page.locator('#input-import-account').setInputFiles({name:'teams.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({teams:all}))});
  await page.locator('#modal-sync').waitFor({state:'hidden'});
  for(const {id} of teams) {
    await page.locator('[data-select-team="'+id+'"]').click();
    assert.equal(await page.locator('[data-slot-eidolon]').count(),4);
    assert(!await page.locator('#btn-pin-baseline').isDisabled(),id);
    const index=Number((await page.locator('#planner-summary .hsr-numero').first().innerText()).replace(/\D/g,''));
    assert.equal(index,expected[id],id);
    const metric=await page.locator('[data-metric]').getAttribute('data-metric');
    assert.equal(metric,['Castorice','MydeiOde','AcheronE0EX','AcheronE2EX'].includes(id)?'action_estimate':'normalized_100');
    console.log('OK Edge •',id,index,metric);
  }
  const pick=id=>page.locator('[data-select-team="'+id+'"]').click();
  const panel=page.locator('#planner-summary');
  const pin=page.locator('#btn-pin-baseline');
  const compare=page.locator('.compare-banner');
  await pick('notices');
  const groups=page.locator('#planner-interactions [data-notice-group]');
  assert.equal(await groups.count(),3);
  for(const group of await groups.all()) {
    if(!await group.evaluate(g=>g.open)) await group.locator('summary').click();
    assert(await group.locator('article').first().isVisible());
  }
  for(const code of ['shield_hp','summon_grant','summon_buff','robin_branch','secondary_heal','gear_speed'])
    assert(await page.locator('[data-notice="'+code+'"]').first().isVisible(),code);
  assert(!await pin.isDisabled());
  const indexText=await panel.innerText();
  await page.locator('[data-notice-group="conflict"] summary').click();
  assert.equal(await panel.innerText(),indexText);
  await pick('PhainonRobin');
  assert.match(await page.locator('[data-notice="robin_branch"]').textContent(),/ATQ/);
  await pick('AcheronE0');
  assert.match(await page.locator('[data-notice="abyss"]').textContent(),/2\/2/);
  console.log('OK v33 • três grupos recolhíveis offline, Escudo × PV, invocação, Sunday, Robin, Acheron e cones 23051/23063');
  for(const t of invalid) {
    await pick(t.id);
    assert(await pin.isDisabled(),t.id);
    assert.match(await panel.innerText(),/Inválido/);
    assert.deepEqual(await page.evaluate(({key,id})=>JSON.parse(localStorage.getItem(key)).teams.find(t=>t.id===id).slots,{key,id:t.id}),t.slots);
  }
  await pick('bad6');
  await page.locator('[data-reset-birds]').click();
  assert(!await pin.isDisabled());
  await pick('bad1');
  await page.locator('[data-clear-slot="4"]').click();
  assert(!await pin.isDisabled());
  await pick('bad0');
  await page.locator('[data-clear-slot="2"]').click();
  assert(!await pin.isDisabled());
  await pick('bad2');
  assert.equal(await page.locator('[data-scenario="attackType"][data-index="0"] option[value="follow"]').count(),0);
  await pick('bad4');
  for(const type of ['skill','follow'])
    assert.equal(await page.locator('[data-scenario="attackType"][data-index="0"] option[value="'+type+'"]').count(),0);
  await pick('solo');
  assert.match(await panel.innerText(),/\b0% vs\. solo/);
  await ex.check();
  assert.equal(await page.locator('[data-scenario="exProc"]').count(),0);
  console.log('OK Edge • 9 cenários inválidos, slots preservados e correção manual de duplicata e 5º slot • Acheron solo 0%');
  await pick('Castorice');
  await pin.click();
  const cd=page.locator('[data-slot="1"][data-stat="critDmg"]');
  await cd.fill('300');
  await cd.blur();
  assert.equal(Number((await panel.locator('.hsr-numero').first().innerText()).replace(/\D/g,'')),21664);
  assert.equal(await compare.count(),1);
  await pick('MydeiOde');
  await pin.click();
  await page.locator('[data-scenario="deicide"]').uncheck();
  assert.equal(await compare.count(),0);
  await pick('PhainonRobin');
  const vibes=page.locator('[data-scenario="vibes"]');
  await vibes.fill('3');
  await vibes.blur();
  assert.equal(await page.locator('[data-scenario="birds"]').inputValue(),'3');
  assert(!await pin.isDisabled());
  await vibes.fill('0');
  await vibes.blur();
  assert.equal(await page.locator('[data-scenario="birds"]').inputValue(),'0');
  assert(!await pin.isDisabled());
  console.log('OK Edge • Garraespectral 19987 → 21664, Deicida isolado, Agitação mantida em 3 e encerrada em 0');
  await pick('AcheronE2');
  await page.locator('#btn-pin-baseline').click();
  await ex.check();
  assert.equal(await compare.count(),1);
  await page.locator('[data-scenario="exProc"]').check();
  assert.equal(await compare.count(),0);
  assert.match(await panel.innerText(),/sem 6 ricochetes/);
  assert.match(await panel.innerText(),/Sem referência solo/);
  console.log('OK Edge • EX na mesma ação comparável, disparo em área separado');
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-scenario="sheetMode"][data-index="0"]').selectOption('calculated');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('#btn-open-sync').click();
  const out=page.waitForEvent('download');
  await page.locator('#btn-export-account').click();
  const body=await readFile(await (await out).path());
  const save=JSON.parse(body);
  assert(save.legacy.keep && save.teams.length===all.length && save.characters['1308'].exEidolon);
  await page.locator('#input-import-account').setInputFiles({name:'qa.json',mimeType:'application/json',buffer:body});
  await page.locator('#modal-sync').waitFor({state:'hidden'});
  await page.reload();
  await page.waitForSelector('.p-state');
  assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).teams,key),save.teams);
  for(const tab of ['roster','cones','relics']) {
    await page.locator('[data-tab="'+tab+'"]').first().click();
    const item=page.locator('#'+tab+'-grid > *').first();
    await item.click();
    await page.locator('#detail-drawer.is-open').waitFor();
    assert.doesNotMatch(await page.locator('#drawer-body').innerText(),/#[0-9]+\[|<unbreak|<color|\\n/);
    await page.locator('#btn-close-drawer').click();
  }
  assert.equal(remote,count);
  assert.deepEqual(errors,[]);
  console.log('OK 390px, JSON ida e volta, 4 abas offline, zero JSON remoto na v33');
} finally {
  await browser?.close();
  server.close();
}
