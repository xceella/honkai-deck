import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { AXES, TAGS, mechanicsOf, validateMechanics } from '../js/mechanics-schema.js';
import { verifyEngineIntegrity } from '../js/catalog-resolver.js';
import { evaluateTeam } from '../js/planner-engine.js';
import { synergyRules } from '../js/synergy-rules.js';
import { HEADING, detectFields, verifyInventory } from './missing-data.mjs';
import { localCatalog, readJSON, scan } from './scan-mechanics.mjs';
import { batches, markdown } from './export-batch.mjs';
import { team, slot } from './lineups.mjs';

export async function level0Tests(catalog) {
  const cli=(script,...args)=>execFileSync(process.execPath,['scripts/'+script+'.mjs',...args],
    {encoding:'utf8',cwd:fileURLToPath(new URL('../',import.meta.url)),maxBuffer:4*1024*1024});
  const report=await readJSON('data/missing-report.json');
  const lock=await readJSON('scripts/review-lock.json');
  verifyInventory(report,lock);
  assert.equal(report.heading,HEADING);
  assert.deepEqual(report.gaps['items.desc'],['131204','131213','131308']);
  assert.deepEqual(report.gaps['character_ranks.semTabelaEX'],['1204','1213','1308']);
  assert.deepEqual(report.gaps['character_skills.params #5'],['1140710','1140711']);
  assert.equal(report.gaps['character_skills.semNó'].length,11);
  assert.equal(report.iconIndex.count,1982);
  for(const [table,id,field] of [['character_skills','140401','desc'],['light_cones','23063','icon'],['characters','1308','tag']]) {
    const copy=structuredClone(catalog.raw);
    copy[table][id][field]=' ';
    const gaps={};
    detectFields(copy,gaps,{});
    assert(gaps[table+'.'+field].includes(id));
    assert.throws(()=>verifyInventory({...report,gaps:{...report.gaps,...gaps}},lock),/sem revisão/);
  }
  console.log('OK inventário • 3 materiais e 3 EX, 2 colunas, 11 níveis, 1.982 ícones • negativos de descrição, ícone e tag');

  assert.equal(AXES.length,8);
  assert.equal(new Set(TAGS).size,TAGS.length);
  const sample=catalog.rules.characters['1404'];
  assert.equal(mechanicsOf(sample).tags.providesShield,false);
  assert.equal(mechanicsOf().tags.providesShield,'unreviewed');
  for(const bad of [{typo:true},{providesShield:1},{energyModel:'yes'},{actionProfile:'basic'}]) {
    const rule={...sample,mechanics:bad};
    assert.throws(()=>validateMechanics(rule));
    const copy={...catalog,rules:structuredClone(catalog.rules)};
    copy.rules.characters['1404']=rule;
    assert(!verifyEngineIntegrity(copy).valid);
  }
  assert.throws(()=>validateMechanics({...sample,auditStatus:'unknown'}));
  const result=scan(catalog);
  assert.deepEqual(result.counts,{characters:94,cones:172,sets:64});
  assert.deepEqual(result.unmapped,[]);
  assert.equal(result.sources.kits,104);
  assert.equal(result.sources.ranks,624);
  assert.deepEqual(new Set(result.matches.map(m=>m.tag)),new Set(TAGS));
  for(const m of result.matches) assert(m.axis && m.characters+m.cones+m.sets>0,m.label);
  for(const [kind,partial,remaining] of [['characters',33,61],['cones',28,144],['sets',20,44]]) {
    const rows=Object.entries(result.entities).filter(([k])=>k.startsWith(kind+':')).map(([,v])=>v);
    assert.equal(rows.filter(r=>r.auditStatus==='phase3_partial').length,partial);
    assert.equal(rows.filter(r=>r.auditStatus==='catalog_only').length,remaining);
  }
  assert(result.entities['characters:1414'].occurrences.some(m=>m.tag==='grantsSummonToAlly'));
  assert(result.entities['characters:1321'].occurrences.some(m=>m.tag==='enablesSuperBreak'));
  assert(result.entities['characters:1005'].occurrences.some(m=>m.sources.some(k=>k.startsWith('novaflare/rank/'))));
  assert.match(cli('scan-mechanics'),/94.+172.+64/);
  assert.deepEqual(JSON.parse(cli('scan-mechanics','--json')),result);
  console.log('OK scanner • 94 / 172 / 64 • 104 kits, 624 ranks, '+TAGS.length+' tags em 8 eixos • negativos de schema');

  const index=batches(catalog);
  assert.equal(index.length,19);
  assert(index.slice(0,18).every(b=>b.length===5) && index.at(-1).length===4);
  assert.equal(new Set(index.flat()).size,94);
  const list=cli('export-batch','--list');
  assert.equal(list.trim().split('\n').length,19);
  assert.equal(list.match(/phase3_partial/g).length,33);
  const first=cli('export-batch','--batch','1');
  assert(first.startsWith('# '+HEADING));
  assert.match(first,/131308/);
  assert.match(first,/### EX independente/);
  assert.match(cli('export-batch','1005','1407'),/Kit legacy[\s\S]+1140710/);
  for(const ids of index) {
    const out=markdown(catalog,report,ids,'QA');
    assert.equal(out.split('#### Rastros principais').length-1,out.split('### Kit ').length-1);
    assert.doesNotMatch(out,/<(?:color|unbreak)|#\d+\[|undefined|NaN/);
    assert.equal(out.match(/#### Rastros principais/g).length,out.match(/- E6 \[/g).length);
    for(const id of ids) assert(out.includes('['+id+']'));
  }
  console.log('OK lotes • --list, --batch 1, IDs livres, 18 × 5 + 4, 94 distintos, variantes e EX');

  const run=(...args)=>evaluateTeam({team:team(...args.map(arg=>typeof arg==='string'?slot(arg):arg)),catalog});
  const find=(r,code)=>r.synergies.find(m=>m.code===code);
  const expect=(r,code,level='conflict')=>{
    const item=find(r,code);
    assert.equal(item?.level,level,code+' • '+JSON.stringify(r.synergies));
    return item;
  };
  const sunday=slot('1313',{eidolon:1});
  const bond=run('1404','1414',sunday);
  assert(!bond.blocked);
  expect(bond,'shield_hp');
  assert(expect(bond,'summon_grant','synergy').active);
  assert(expect(bond,'summon_buff','synergy').active);
  assert.equal(bond.carry.memoBonuses.defIgnore,40);
  const alone=run('1404',sunday);
  assert.equal(expect(alone,'summon_buff','synergy').active,false);
  assert.equal(alone.carry.memoBonuses.defIgnore,0);
  const gepard=run('1104','1407');
  expect(gepard,'shield_hp');
  assert(gepard.blocked && gepard.state==='partial');
  expect(run('1205','1304'),'shield_hp');
  console.log('OK Escudo × PV • Dan Heng PT + Mydei, Gepard + Castorice, Aventurine + Blade • Sunday E1 desligado/ativo');

  for(const id of ['1308','1408','1407','1415','1220','1511'])
    expect(run(id,'1217'),'zero_energy');
  assert(!find(run('1404','1217'),'zero_energy'));
  expect(run('1407','1408'),'territory');
  expect(run('1404','1101'),'atk_hp');
  expect(run('1404','1303'),'slow_timing');
  expect(run(slot('1308',{relic1Id:'124'}),'1303'),'slow_timing');
  assert(!find(run(slot('1308',{relic1Id:'124',relic2Id:'119'}),'1303'),'slow_timing'));
  expect(run('1201','1213'),'sp_pressure');
  assert(!find(run('1201','1213','1306'),'sp_pressure'));
  console.log('OK Energia × 6 contadores, Território, ATQ × PV, VEL e Poetisa 4p/2p, gargalo de SP');

  for(const [atk,branch] of [[2900,'atk'],[1950,'critDmg'],[2000,'critDmg']]) {
    const a=slot('1404'); a.stats.atk=atk;
    const r=run(a,slot('1512',{robinTarget:0,field:true,birds:3,vibes:30}));
    const explanation=expect(r,'robin_branch','synergy');
    assert.equal(explanation.branch,branch);
    assert.equal(explanation.ally,r.carry.preConv.atk);
    assert.equal(explanation.source,r.slots[1].preConv.atk);
    assert(r.carry.combat[branch]>r.carry.preConv[branch]);
  }
  // A entrada de 1.950 passa de 2.000 só após os buffs próprios de Phainon.
  const ph=slot('1408'); ph.stats.atk=1950;
  assert.equal(expect(run(ph,slot('1512',{robinTarget:0})),'robin_branch','synergy').branch,'atk');
  const ach=slot('1308',{attackType:'ult'});
  assert(!expect(run(ach,'1106'),'abyss','synergy').active);
  assert(expect(run(ach,'1106','1218'),'abyss','synergy').active);
  assert.equal(expect(run({...ach,eidolon:2},'1106'),'abyss','synergy').need,1);
  console.log('OK Robin Summeretto • ATQ maior, menor e igual em preConv • Acheron 1/2, 2/2 e E2');
  const gear=(id,coneId,state)=>slot(id,{coneId,gear:{[coneId]:{state}},robinTarget:0});
  for(const [id,cone,code] of [['1414','23051','secondary_heal'],['1512','23063','gear_speed']]) {
    const r=run('1308',gear(id,cone,'on'));
    assert.equal(expect(r,code,'dynamic').sourceId,cone);
    assert(!find(run('1308',gear(id,cone,'off')),code));
    assert(!find(run('1308',gear('1404',cone,'on')),code));
  }
  assert(!expect(run('1401','1404'),'erudition','synergy').active);
  assert(expect(run('1401','1405'),'erudition','synergy').active);
  const mirror=gear('1303','23019','on');
  expect(run('1308',mirror),'zero_energy');
  const before=structuredClone(bond);
  synergyRules(bond.slots.filter(s=>s.char),bond.carry);
  assert.deepEqual(bond,before);
  console.log('OK 23051 cura e 23063 VEL • ativos, desligados e fora do Caminho • saída sem mutação');
  console.log('PASS level0-tests');
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  await level0Tests(await localCatalog());
