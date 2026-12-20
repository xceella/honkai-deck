// Teste local opcional. Requer Edge, playwright-core e a base da Fase 1 no Git.
// PLAYWRIGHT_CORE aponta para o index.mjs do pacote se instalado fora do checkout.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { upstream } from './build-catalog.mjs';
import { REVISION } from '../js/data-loader.js?v=29';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const {chromium}=await import(process.env.PLAYWRIGHT_CORE
  ? pathToFileURL(resolve(process.env.PLAYWRIGHT_CORE)).href : 'playwright-core');
const old='8d839fe768615a0bf861abc7b13af128cb8d4126';
const raw=await upstream();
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
    const buffer=prev ? execFileSync('git',['show',old+':'+path],{stdio:['ignore','pipe','ignore']}) : await readFile(path);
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
    if(!url.includes('/index_new/pt/')) return route.abort();
    assert(url.includes(REVISION));
    remote++;
    return route.fulfill({json:raw[url.split('/').pop().split('.')[0]],headers:{'Access-Control-Allow-Origin':'*'}});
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
  await check(28);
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
    await check(28);
    console.log('OK',failure==='cut'?'HTTP 503 em catalog.json':'HTTP 200 corrompido em cone_rules.json','• v28 íntegra offline e conta preservada');
    await ctx.setOffline(false);
  }
  const count=remote;
  await page.close();
  page=await ctx.newPage();
  page.setDefaultTimeout(12000);
  await ctx.setOffline(true);
  await page.goto(url);
  await page.waitForSelector('.p-state');
  await check(29);
  console.log('OK atualização completa v29 offline');
  const choose=async (slot,id,cone)=>{
    await page.locator('[data-open-char-picker="'+slot+'"]').first().click();
    const search=page.locator('#drawer-body input[type=search], #drawer-body input[type=text]').first();
    if(!await page.locator('[data-pick-char="'+id+'"]').count()) await search.fill(raw.characters[id].name);
    await page.locator('[data-pick-char="'+id+'"]').click();
    await page.locator('[data-gear="'+cone+'"][data-field="state"]').selectOption('on');
  };
  await page.locator('[data-open-cone-picker="0"]').first().click();
  await page.locator('[data-pick-cone="23059"]').click();
  await page.locator('[data-gear="23059"]').selectOption('on');
  const pin=page.locator('#btn-pin-baseline');
  assert(!await pin.isDisabled());
  await pin.click();
  await page.locator('[data-slot-eidolon="0"]').selectOption('1');
  assert.match(await page.locator('#planner-summary').innerText(),/RES:\s*\+20/);
  console.log('OK Mortenax E0/E1 + 23059 Purgatório e RES +20');
  await choose(1,'1512','23063');
  await page.locator('[data-scenario="robinTarget"]').selectOption('-1');
  await page.locator('[data-scenario="field"][data-index="1"]').check();
  await page.locator('[data-scenario="vibes"]').fill('30');
  await page.locator('[data-scenario="vibes"]').press('Tab');
  assert(!await pin.isDisabled());
  console.log('OK Robin E0 + 23063 Nova Melodia, Campo 30');
  await choose(2,'1303','23019');
  assert(!await pin.isDisabled());
  assert.doesNotMatch(await page.locator('#planner-summary').innerText(),/NaN|undefined/);
  console.log('OK Ruan Mei E0 + 23019 Suprema e índice do trio');
  await page.setViewportSize({width:390,height:844});
  await page.locator('[data-scenario="sheetMode"][data-index="0"]').selectOption('calculated');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('#btn-open-sync').click();
  const out=page.waitForEvent('download');
  await page.locator('#btn-export-account').click();
  const body=await readFile(await (await out).path());
  const save=JSON.parse(body);
  assert(save.legacy.keep && save.teams[0].slots[0].gear['23059'].state==='on');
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
  console.log('OK 390px, JSON ida e volta, 4 abas offline, zero JSON remoto na v29');
} finally {
  await browser?.close();
  server.close();
}
