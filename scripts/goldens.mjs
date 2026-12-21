import assert from 'node:assert/strict';
import { resolveKit } from '../js/catalog-resolver.js';
import { NOVAFLARE, ODE } from '../js/engine-contract.js?v=33';
import { lineups, expected, team, slot } from './lineups.mjs';
import { createHash } from 'node:crypto';
import { semanticTests } from './semantic-tests.mjs';
import { ACTIONS } from '../js/action-contract.js?v=33';

// Matriz de aceite revisada, independente dos limites de despacho em produção.
export const EXPECTED_E = {
  1404:6,8008:6,1306:6,1303:6,
  1415:5,1403:5,1313:5,
  1408:3,1407:3,1409:3,1412:3,1309:3,1101:3,1308:3,1507:3,
  1413:0,1414:0,1402:0,1405:0,1406:0,1410:0,1005:0,1307:0,1217:0,
  1310:0,1510:0,1512:0,1321:0,1106:0,1218:0,1225:0,1208:0,1401:0
};
import { createDefaultTeam, evaluateTeam } from '../js/planner-engine.js';

const close = (x,y) => assert(Math.abs(x-y)<1e-7,x+' != '+y);

export function treeTests(catalog) {
  const kit = (id,e=0,variant) => resolveKit(catalog,id,e,variant);
  const pending = new Set(),levels=[];
  let variants=0, ranks=0;
  for (const {id} of catalog.characters) {
    for (const variant of NOVAFLARE.has(id)?['novaflare','legacy']:['standard']) {
      for(let e=0;e<=6;e++) {
        const k=kit(id,e,variant);
        for(const skill of k.skills) {
          if(!skill.pending && [0,3,5].includes(e)) levels.push([id,variant,e,skill.id,skill.level].join('/'));
          if(skill.pending) pending.add(skill.id);
          else if(skill.rows) assert.deepEqual(skill.row,skill.params[skill.level-1]);
        }
        if(!e && variant==='novaflare') {
          variants++;
          ranks+=k.ranks.length;
          assert.deepEqual(k.ranks.map(x=>x.id),kit(id,0,'legacy').ranks.map(x=>'1'+x.id));
          assert.equal(kit(id).assumed,true);
          assert(k.skills.every(x=>x.id.startsWith('1'+id)));
        }
      }
    }
  }
  // Fotografia independente das árvores e ranks PT, inclusive IDs compartilhados.
  assert.equal(levels.length,2400);
  assert.equal(createHash('sha256').update(levels.sort().join('|')).digest('hex'),
    '5825bd65679e47e981cc58c5e7c8b548c3c28f843781cea4e5a520782927738b','Drift nos níveis E0/E3/E5');
  console.log('OK A07 • 2.400 níveis E0/E3/E5 conferidos contra referência independente');
  assert.equal(variants,10);
  assert.equal(ranks,60);
  assert.deepEqual([...pending].sort(),["150110","150129","150229","150329","150529","150629","150909","151129","151329","800929","801029"]);
  assert.equal(Object.keys(catalog.raw.character_ranks).filter(id=>catalog.raw.character_skills[id]).length,548);
  const ode=e=>kit('1415',e).bySkill['1141513'];
  assert.equal(ode(0).level,6);
  close(ode(0).row[0],.16);
  assert.equal(ode(3).level,7);
  close(ode(3).row[0],.176);
  assert.equal(kit('1415',3).bySkill['1141503'].level,6);
  assert.equal(kit('1415',5).bySkill['1141503'].level,7);
  assert.equal(kit('8008').bySkill['1800701'].nodeId,'8008301');
  assert.equal(kit('8008').skills.filter(x=>['8008301','8008302'].includes(x.nodeId)).length,5);
  const bad=structuredClone(catalog);
  bad.raw.character_skills['1141513'].params.splice(5,1);
  assert.throws(()=>resolveKit(bad,'1415',0),/Linha/);
  const team=createDefaultTeam();
  team.slots[0].charId='1415';
  assert.equal(evaluateTeam({catalog:bad,team}).state,'invalid');
  const mixed=structuredClone(catalog);
  mixed.raw.character_ranks['1100503'].level_up_skills[0].id='100502';
  assert.throws(()=>resolveKit(mixed,'1005',3),/Vínculo/);
  const badNode=structuredClone(catalog);
  badNode.raw.character_skill_trees['8008301'].level_up_skills[0].id='141501';
  assert.throws(()=>resolveKit(badNode,'8008',0),/Vínculo/);
  assert.equal(firstState(mixed,'1005'),'invalid');
  function firstState(catalog,id) {
    const t=createDefaultTeam();
    t.slots[0].charId=id;
    return evaluateTeam({team:t,catalog}).state;
  }
  console.log('OK 763 kits E0–E6 • 10 Novaflare / 60 ranks • 548 colisões isoladas • 11 pendentes • Mem e Odes • negativos linha e variante');
}


function permutations(list) {
  if (!list.length) return [[]];
  return list.flatMap((x,i)=>permutations(list.filter((_,j)=>j!==i)).map(rest=>[x,...rest]));
}

export function goldens(catalog) {
  const run=t=>evaluateTeam({catalog,team:t});
  const trial=(...slots)=>run(team(...slots));
  const first=(...slots)=>trial(...slots).slots[0];
  semanticTests(catalog);
  const teams=lineups();
  for(const [label,t] of Object.entries(teams)) {
    const x=run(t);
    assert(!x.blocked,label+JSON.stringify(x.coverage.filter(c=>c.state==='partial'||c.state==='invalid')));
    assert.equal(x.slots.filter(s=>s.state==='covered').length,4);
    assert.equal(x.carry.layers.effectiveIndex,expected[label],label);
    const special=['MydeiOde','Castorice','AcheronE0EX','AcheronE2EX'].includes(label);
    assert.equal(x.metric.kind,special?'action_estimate':'normalized_100');
    console.log('OK golden',label,'4/4 •',x.metric.kind,x.carry.layers.effectiveIndex,'• solo',x.carry.soloLayers.effectiveIndex);
  }
  const m=slot('1404',{stats:{hp:4500,critRate:5,critDmg:100},attackType:'skill',ode:true});
  for(const e of [0,2,3,5]) {
    const c=slot('1415',{eidolon:e});
    const ordinary=first(m,c,slot('1409'));
    const chosen=first({...m,deicide:true},c,slot('1409'));
    close(ordinary.combat.critRate,11);
    close(ordinary.combat.hp,ordinary.preConv.hp*1.5);
    assert.deepEqual(chosen.combat,ordinary.combat);
    close(ordinary.attack.critDmg,0);
    close(chosen.attack.critDmg,e>=3?220:200);
    close(chosen.attack.coefficient,2.8);
    close(chosen.combat.trueDmg,(e===5?26.4:24)+(e>=2?6:0));
    assert.equal(first({...m,deicide:true,vengeance:false},c).state,'invalid');
  }
  assert.equal(Object.keys(ODE).length,14);
  const odeKit=first(slot('1415')).kit;
  assert.deepEqual(Object.values(ODE).sort(),odeKit.skills.filter(x=>/^Ode /.test(x.name)).map(x=>Number(x.id)).sort());
  for(const [id,n] of Object.entries(ODE)) {
    if(id==='1415') continue;
    const x=trial(slot(id,{ode:true}),slot('1415'));
    assert.equal(x.blocked,id==='8008');
    assert(x.slots[1].references.some(r=>r.includes('['+n+']')),id);
  }
  for (const [e,atk] of [[0,800],[3,880]]) {
    const t=first(slot('8008',{ode:true,demiHp:5000,demiCrit:50}),slot('1415',{eidolon:e}));
    close(t.combat.atk,2000+atk);
    close(t.memoBonuses.atkFlat,atk);
    close(t.combat.critRate,50+36*(e?1.1:1));
  }
  const odeCase=(id,q={})=>first(slot(id,{ode:true,...q}),slot('1415'));
  close(odeCase('1402',{stance:true,memoActive:true,seamSpeed:200,threads:6}).combat.defIgnore,36);
  close(odeCase('1405',{knowledge:true,attackType:'skill'}).attack.dmgBonus,60);
  close(odeCase('1406').combat.defShred,20);
  close(odeCase('1406',{patron:false}).combat.defShred,12);
  close(odeCase('1410').combat.dmgBonus,140);
  close(odeCase('1414').combat.dmgBonus,44);
  close(odeCase('1412').combat.critDmg,130);
  close(odeCase('1413').memoBonuses.critDmg,15+60+15+175*.36);
  const c2=slot('1415',{eidolon:2});
  const o=trial(m,c2,slot('1313',{ode:true}),slot('1403',{ode:true}));
  close(o.carry.combat.trueDmg,42);
  close(o.slots[2].combat.dmgBonus-o.slots[1].combat.dmgBonus,40);
  close(o.slots[3].combat.defIgnore,12);
  for(const [id,expectedCd] of [['1404',0],['1408',0],['1310',0],['1507',25]]) {
    const x=first(slot(id,{attackType:id==='1507'?'follow':id==='1310'?'break':'skill'}),slot('1309'));
    close(x.attack.critDmg,expectedCd);
    close(x.combat.critDmg,id==='1408'?150:id==='1507'?180:120);
  }
  // Ossos aplica a mesma parcela à ficha e ao Memoespírito. A conversão só pode lê-la uma vez.
  const withBones=trial(slot('1404'),slot('8008',{planarId:'319'}));
  close(withBones.carry.combat.critDmg-100,24+withBones.slots[1].preConv.critDmg*.12);
  for(const [id,e,bonus] of [['1408',0,28],['1407',4,34],['1308',4,34],['1217',0,36],['1217',4,36]]) {
    const x=trial(slot(id),slot('8008',{eidolon:e}));
    close(x.carry.combat.trueDmg,bonus);
    close(x.carry.combat.critDmg-x.carry.preConv.critDmg,e>=3?39.6:36);
    assert.equal(x.slots[1].kit.bySkill['1800701'].nodeId,'8008301');
  }
  for(const [e,n,mult] of [[0,0,1],[0,1,1.15],[0,2,1.60],[2,1,1.60],[2,2,1.60]]) {
    const t=slot('1308',{eidolon:e,attackType:'ult'});
    const x=first(t,...[slot('1106'),slot('1218')].slice(0,n));
    close(x.layers.independent,mult);
    close(x.combat.dmgBonus,0);
    close(x.attack.resShred,20);
  }
  for(const e of [0,2]) {
    const base=run(teams['AcheronE'+e]);
    const ex=run(teams['AcheronE'+e+'EX']);
    assert.deepEqual(base.carry.combat,ex.carry.combat);
    close(ex.carry.layers.coefficient,3);
    close(ex.carry.attack.resShred,0);
    assert.notEqual(ex.comparisonKey,base.comparisonKey);
    const off=slot('1308',{eidolon:e,attackType:'ult'});
    const active={...off,exEidolon:true};
    assert.deepEqual(first(off).layers,first(active).layers);
  }
  for(const id of ['1204','1213']) {
    const ex=first(slot(id,{exEidolon:true,exWindow:true}));
    close(ex.combat.dmgBonus,240);
    assert.equal(ex.state,'partial');
  }
  assert.equal(first(slot('1404',{exEidolon:true})).state,'invalid');
  assert.equal(first(slot('1308',{exEidolon:true,exProc:true,attackType:'skill'})).state,'invalid');
  const stale=slot('1308',{exEidolon:false,exProc:true,attackType:'ult'});
  assert.equal(first(stale).state,'invalid');
  const blade=slot('1507',{eidolon:2});
  assert.equal(first(blade).state,'partial');
  for(const type of ['ult','follow']) {
    const x=first({...blade,attackType:type},slot('1309'));
    close(x.attack.dmgBonus,75);
    close(x.attack.critDmg,25);
  }
  console.log('OK Odes por alvo, E2 distinto, Mem 28/34/36, Abismo 1/1.15/1.60, EX, Mortenax e Robin sem vazamento');
  for(const memoActive of [true,false]) for(const eidolon of [0,1,2]) {
    const s=first(slot('1402',{memoActive}),slot('1313',{eidolon}));
    close(s.combat.dmgBonus,(memoActive?80:30)+(eidolon>=2?30:0));
    close(s.combat.critDmg,142);
    close(s.combat.defIgnore,eidolon?16:0);
    close(s.memoBonuses.defIgnore,memoActive && eidolon?40:0);
  }
  for(const id of ['1005','1306','1310']) {
    const original=slot(id);
    const copy=structuredClone(original);
    const x=first(original);
    assert.equal(x.kit.variant,'novaflare');
    assert(x.kit.assumed);
    assert.deepEqual(copy,original);
    assert.equal(first({...original,variant:'legacy'}).state,'partial');
    assert.equal(first({...original,variant:'standard'}).state,'invalid');
  }
  const sparkle=first(slot('1404'),slot('1306',{eidolon:2}));
  close(sparkle.combat.vuln,30);
  close(sparkle.combat.critDmg,169);
  close(sparkle.combat.defShred,30);
  close(sparkle.combat.resPen,10);
  const bronya=first(slot('1404'),slot('1101'));
  close(bronya.combat.atk,2000+.55*bronya.base.atk);
  close(bronya.combat.dmgBonus,76);
  close(bronya.combat.critDmg,136);
  close(first(slot('1512',{robinTarget:-1})).combat.critRate,100);
  close(first(slot('1409')).combat.effRes,50);
  close(first(slot('1106')).combat.dmgBonus,20);
  const da=trial(slot('1321'),slot('1303'));
  close(da.slots[0].combat.breakEffect,120);
  close(da.slots[1].combat.breakEffect,120+120*.24+50);
  close(first(slot('1310')).combat.breakVuln,20);
  const me=team(slot('1408'),slot('1303',{eidolon:2}));
  close(run(me).carry.attack.atk,0);
  me.enemy.broken=true;
  close(run(me).carry.attack.atk,run(me).carry.base.atk*.4);
  const swan=first(slot('1307',{stats:{ehr:120,elemDmg:0}}));
  close(swan.combat.dmgBonus,72);
  close(swan.combat.defShred,20.8);
  close(swan.combat.vuln,25);
  const kafka=first(slot('1005',{stats:{ehr:65,atk:1500}}),slot('1106'));
  close(kafka.combat.atk,1500+kafka.base.atk);
  const huo=first(slot('1401'),slot('1217'));
  close(huo.combat.atk,2000+huo.base.atk*1.44);
  const f=first(slot('1404'),slot('1225',{breaks:2,stats:{breakEffect:200}}));
  close(f.combat.breakEffect,166);
  close(f.combat.defShred,18);
  const h=first(slot('1510',{signal:true,protocolOff:true}));
  close(h.combat.critDmg,180);
  close(h.combat.dmgBonus,20);
  close(h.combat.resPen,20);
  assert.equal(first(slot('1510',{protocolOff:true,attackType:'assist'})).state,'partial');
  assert.equal(first(slot('1512',{robinTarget:-1,eidolon:1})).state,'partial');
  close(first(slot('1402',{stance:true,seamSpeed:200,memoActive:true})).combat.atk,2000+130*7.2+200*3.6);
  const anaxa=first(slot('1405',{weaknesses:7}));
  close(anaxa.combat.critDmg,240);
  close(anaxa.combat.defIgnore,28);
  close(first(slot('1406',{stats:{spd:170,critRate:5}})).combat.critRate,55);
  const hy=first(slot('1410',{stats:{ehr:120,elemDmg:0}}));
  close(hy.combat.defShred,25);
  close(hy.combat.dmgBonus,90);
  close(first(slot('1404'),slot('1414')).combat.atk,2300);
  close(run(teams.Castorice).carry.memoBonuses.critDmg,175*.24+50);
  close(run(teams.Castorice).carry.attack.independent,1.4);
  close(run(teams.Phainon).carry.attack.critDmg,72);
  close(run(teams.Phainon).carry.combat.resPen,30);
  // Valores por camada, sem reaproveitar as fórmulas ou a tabela do executor.
  const own=(id,eidolon,q={})=>first(slot(id,{eidolon,...q}));
  const support=(id,eidolon,q={})=>first(slot('1408'),slot(id,{eidolon,...q}));
  close(own('1404',2).combat.defIgnore,15);
  close(own('1404',4).combat.critDmg,130);
  const deicide=first(slot('1404',{eidolon:3,ode:true,deicide:true,attackType:'skill'}),slot('1415'));
  close(deicide.attack.coefficient,3.38);
  close(own('1408',1).combat.critDmg-own('1408',0).combat.critDmg,50);
  close(own('1408',2).combat.resPen,20);
  close(own('1408',3).kit.bySkill['140803'].row[0],10.56);
  close(own('1407',3).combat.resShred,22);
  close(support('1403',3).combat.vuln,33);
  close(support('1403',4).combat.defIgnore,18);
  close(support('1403',5).combat.resPen,26.4);
  close(support('1409',1).combat.hp-support('1409',0).combat.hp,support('1409',1).base.hp*.5);
  close(own('1409',2,{loss:true}).combat.spd-own('1409',1,{loss:true}).combat.spd,own('1409',2).base.spd*.3);
  close(support('1409',3).combat.hp-support('1409',2).combat.hp,support('1409',3).base.hp*.03+67.5);
  close(support('1412',1).combat.defIgnore,16);
  close(support('1412',2).combat.dmgBonus,40);
  close(first(slot('1408',{attackType:'skill'}),slot('1412',{peerage:true,eidolon:3})).attack.critDmg,79.2);
  close(support('8008',5).combat.trueDmg,36);
  close(support('1313',3).combat.critDmg-support('1313',0).combat.critDmg,4.4);
  close(support('1313',5).combat.dmgBonus,63);
  close(support('1309',1).combat.resPen,24);
  close(support('1309',2).combat.spd-support('1309',1).combat.spd,support('1309',2).base.spd*.16);
  close(support('1309',3).combat.atk-own('1408',0).combat.atk,716.4);
  close(support('1101',2,{acted:true}).combat.spd-support('1101',1).combat.spd,support('1101',2).base.spd*.3);
  close(support('1101',3).combat.critDmg-support('1101',0).combat.critDmg,2.4);
  close(support('1306',3).combat.critDmg-support('1306',2).combat.critDmg,6);
  close(support('1306',5).combat.vuln,32.64);
  close(support('1306',6).combat.critDmg-support('1306',5).combat.critDmg,30);
  close(own('1308',1,{attackType:'ult'}).attack.critRate,18);
  close(own('1308',3).kit.bySkill['130803'].row[5],4.0176);
  close(support('1303',1).combat.defIgnore,20);
  close(support('1303',3).combat.resPen,27);
  close(own('1303',4,{recentBreak:true}).combat.breakEffect-own('1303',3).combat.breakEffect,100);
  close(support('1303',5).combat.dmgBonus-support('1303',4).combat.dmgBonus,3.2);
  close(own('1507',3,{attackType:'follow'}).combat.vuln,54);
  assert.deepEqual(Object.keys(ACTIONS).sort(),Object.keys(EXPECTED_E).sort());
  const count=Object.keys(EXPECTED_E).length;
  console.log('OK A08 • incrementos e coeficientes individuais em E1–E6');
  let ranks=0;
  for(const [id,max] of Object.entries(EXPECTED_E)) for(let e=0;e<=6;e++) {
    const x=first(slot(id,{protocolOff:true,robinTarget:-1,attackType:id==='1507'?'follow':'general',eidolon:e}));
    assert.equal(x.state,e<=max?'covered':'partial',id+' E'+e);
    if(e<=max) ranks++;
  }
  assert.equal(ranks,Object.values(EXPECTED_E).reduce((sum,max)=>sum+max+1,0));
  const other=Object.keys(catalog.rules.characters).filter(id=>!(id in EXPECTED_E));
  assert.equal(other.length+count,94);
  for(const id of other) for(let eidolon=0;eidolon<=6;eidolon++) assert.equal(first(slot(id,{eidolon})).state,'partial',id+' E'+eidolon);
  console.log('OK',other.length,'personagens fora do lote em Parcial • kits legados sem fallback');
  console.log('OK',count,'personagens •',ranks,'faixas individuais em E0–E6 •',7*(count+other.length),'verificações de cobertura');
  for(const [speed,dmg] of [[134.99,0],[135,12],[159.99,12],[160,18]]) {
    close(first(slot('1507',{field:false,planarId:'311',stats:{spd:speed,elemDmg:0}})).combat.dmgBonus,dmg);
  }
  for(const [be,type,ignore] of [[149,'break',0],[150,'break',10],[250,'break',10],
      [249,'superBreak',10],[250,'superBreak',25],[250,'skill',0]]) {
    const s=first(slot('1507',{relic1Id:'119',attackType:type,stats:{breakEffect:be}}));
    close(s.attack.defIgnore,ignore);
    close(s.combat.defIgnore,0);
  }
  close(first(slot('1507',{relic1Id:'119',sheetMode:'calculated'})).build.breakEffect,116);
  for(const [id,bonus] of [['1401',4],['1408',0],['1308',0],['1407',0],['1217',0]]) {
    const base=first(slot(id)),set=first(slot(id,{planarId:'328'}));
    close(set.combat.dmgBonus-base.combat.dmgBonus,bonus);
  }
  const mock=structuredClone(catalog);
  mock.charsMap.get('1401').maxSp=400;
  close(evaluateTeam({team:team(slot('1401',{planarId:'328'})),catalog:mock}).carry.combat.dmgBonus,32);
  console.log('OK 119 Quebra 150 / Superquebra 250 • 311 VEL 135/160 • 328 Energia zero, 220 e teto de 32%');
  let orders=0;
  for (const group of [
    [slot('1408'),slot('1313'),slot('1309',{eidolon:2}),slot('1412')],
    [slot('1415',{stats:{spd:175}}),slot('1303'),slot('1101'),slot('1306')],
    [slot('1408'),slot('1512',{field:true,birds:3,vibes:30,robinTargetId:'1408'}),slot('1309'),slot('1101')],
    [slot('1407'),slot('1413'),slot('8008'),slot('1409')],
    [slot('1310'),slot('1321'),slot('1303'),slot('1225',{breaks:2})]
  ]) {
    let reference;
    for(const order of permutations(group)) {
      const t=team(...order);
      t.carrySlot=order.indexOf(group[0]);
      const x=run(t);
      assert(!x.blocked);
      const stats=Object.fromEntries(x.slots.map(s=>[s.char.id,[s.combat,s.preConv,s.memoBonuses,s.layers]]));
      reference??=stats;
      assert.deepEqual(stats,reference);
      assert(x.slots.every(s=>Object.isFrozen(s.preConv)));
      orders++;
    }
  }
  for (const order of permutations([slot('1507'),slot('1106'),slot('1303',{planarId:'317'}),slot('1208')])) {
    const x=trial(...order);
    for(const s of x.slots) close(s.combat.atk,2000+(s.index===0 && s.char.id!=='1303'?s.base.atk*.12:0));
  }
  console.log('OK',orders,'ordens sem desvio de preConv • 24 posições de Lushaka');
}
