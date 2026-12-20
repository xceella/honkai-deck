// Teste local opcional. Requer Edge, playwright-core e a base da Fase 2 no Git.
// PLAYWRIGHT_CORE aponta para o index.mjs do pacote se instalado fora do checkout.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { lineups, expected } from './lineups.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const {chromium}=await import(process.env.PLAYWRIGHT_CORE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_CORE)).href : 'playwright-core');
const old='7c57a1062dd0c658f395714946494c4257d908bd';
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
  browser=await chromium.launch({channel:'msedge',headless:true});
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
  await check(29);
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
    await check(29);
    console.log('OK',failure==='cut'?'HTTP 503 em catalog.json':'HTTP 200 corrompido em cone_rules.json','• v29 íntegra offline e conta preservada');
    await ctx.setOffline(false);
  }
  const count=remote;
  await page.close();
  page=await ctx.newPage();
  page.setDefaultTimeout(12000);
  await ctx.setOffline(true);
  await page.goto(url);
  await page.waitForSelector('.p-state');
  await check(30);
  console.log('OK atualização completa v30 offline');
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
  await page.locator('#btn-open-sync').click();
  await page.locator('#input-import-account').setInputFiles({name:'teams.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({teams}))});
  await page.locator('#modal-sync').waitFor({state:'hidden'});
  for(const {id} of teams) {
    await page.locator('[data-select-team="'+id+'"]').click();
    assert.equal(await page.locator('[data-slot-eidolon]').count(),4);
    assert(!await page.locator('#btn-pin-baseline').isDisabled(),id);
    const index=Number((await page.locator('#planner-summary .hsr-numero').first().innerText()).replace(/\D/g,''));
    assert.equal(index,expected[id],id);
    console.log('OK Edge •',id,index);
  }
  await page.locator('[data-select-team="AcheronE2"]').click();
  await page.locator('#btn-pin-baseline').click();
  await ex.check();
  await page.locator('[data-scenario="exProc"]').check();
  assert.match(await page.locator('#planner-summary').innerText(),/→/);
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-scenario="sheetMode"][data-index="0"]').selectOption('calculated');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('#btn-open-sync').click();
  const out=page.waitForEvent('download');
  await page.locator('#btn-export-account').click();
  const body=await readFile(await (await out).path());
  const save=JSON.parse(body);
  assert(save.legacy.keep && save.teams.length===teams.length && save.characters['1308'].exEidolon);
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
  console.log('OK 390px, JSON ida e volta, 4 abas offline, zero JSON remoto na v30');
} finally {
  await browser?.close();
  server.close();
}
