import assert from 'node:assert/strict';
import { evaluateTeam } from '../js/planner-engine.js';
import { resolveKit, verifyEngineIntegrity } from '../js/catalog-resolver.js';
import { lineups, team, slot } from './lineups.mjs';

export function semanticTests(catalog) {
  const fixtures=lineups();
  const run=t=>evaluateTeam({team:t,catalog});
  const test=(name,fn)=>{ fn(); console.log('OK',name); };
  const reject=t=>{
    const before=structuredClone(t);
    const x=run(t);
    assert.deepEqual(t,before);
    assert.equal(x.state,'invalid');
    assert(x.blocked && x.comparisonKey===null);
    assert(x.slots.every(s=>s.layers.effectiveIndex===null));
    return x;
  };
  test('A01 • 140709, duas parcelas sensíveis a Noite Eterna',()=>{
    const measure=cd=>{
      const t=structuredClone(fixtures.Castorice);
      t.slots[1].stats.critDmg=cd;
      return run(t).carry;
    };
    const a=measure(100),b=measure(300);
    assert.equal(a.layers.effectiveIndex,19987);
    assert.equal(b.layers.effectiveIndex,21664);
    assert.equal(a.metric.kind,'action_estimate');
    assert.deepEqual(a.metric.coefficients,[.30,.50]);
    assert.equal(a.memoBonuses.critDmg,92);
    assert.equal(b.memoBonuses.critDmg,140);
    assert.equal(a.layers.parts[0].raw,b.layers.parts[0].raw);
    assert(b.layers.parts[1].raw>a.layers.parts[1].raw);
    assert.equal(a.layers.parts[1].critDmg,192);
    assert.equal(b.layers.parts[1].critDmg,240);
    for(const s of [a,b]) {
      const [hero,dragon]=s.layers.parts;
      assert.equal(hero.dmgMult,dragon.dmgMult);
      assert.equal(s.layers.effectiveIndex,Math.round(hero.raw+dragon.raw));
    }
    const cast=slot('1407',{attackType:'skill'});
    const sunday=slot('1313',{eidolon:1,coneId:'23034',gear:{23034:{target:0,stacks:3}}});
    const pair=run(team(cast,sunday)).carry.layers.parts;
    assert.deepEqual(pair.map(p=>p.defIgnoreEff),[16,40]);
    assert.deepEqual(pair.map(p=>p.critDmg),[142,142]);
    assert.deepEqual(pair.map(p=>p.effCritRate),[70,70]);
    assert.equal(pair[0].dmgMult,pair[1].dmgMult);
    const bronya=run(team(cast,slot('1101'))).carry.layers.parts;
    assert(Math.abs(bronya[0].dmgMult-bronya[1].dmgMult-.66)<1e-7);
    console.log('Garraespectral 100% → 300%',a.layers.effectiveIndex,'→',b.layers.effectiveIndex);
  });
  test('A02a • Mydei sem Ataque Extra natural, conversão E2 só na Suprema',()=>{
    const x=reject(team(slot('1404',{attackType:'follow'}),slot('1309')));
    assert.equal(x.slots[0].attack.critDmg,0);
    const converted=run(team(slot('1404',{attackType:'ult'}),slot('1507',{eidolon:2}),slot('1309')));
    assert(!converted.blocked);
    assert.equal(converted.carry.attack.critDmg,25);
  });
  test('A02b • Sunday E1 exige fonte de invocação, vínculo de Dan Heng PT só no Carry',()=>{
    const m=slot('1404',{hasSummon:true}),sun=slot('1313',{eidolon:1}),dan=slot('1414');
    const bad=reject(team(m,sun));
    assert.equal(bad.slots[0].memoBonuses.defIgnore,0);
    const ok=run(team(m,sun,dan));
    assert(!ok.blocked);
    assert.equal(ok.carry.memoBonuses.defIgnore,40);
    assert.equal(ok.carry.combat.dmgBonus,80);
    reject(team(slot('1408'),m,dan,sun));
  });
  test('A02c • Mortenax exige Campo e Carga suficiente',()=>{
    for(const attackType of ['skill','follow']) reject(team(slot('1507',{attackType,field:false})));
    reject(team(slot('1507',{attackType:'follow',charge:8})));
    reject(team(slot('1507',{attackType:'skill',aboveOneHp:false})));
    assert(!run(team(slot('1507',{attackType:'follow',charge:2,eidolon:2}))).blocked);
  });
  const birds=(birds,vibes,field)=>team(slot('1512',{birds,vibes,field,robinTarget:-1}));
  test('A04a • zero encerra Agitação',()=>reject(birds(3,0,true)));
  test('A04b • progressão 6/12, manutenção abaixo de 12 e estados contraditórios',()=>{
    for(const n of [1,3]) reject(birds(n,30,false));
    reject(birds(1,6,false));
    reject(birds(2,12,false));
    for(const args of [[0,0,false],[1,5,false],[2,6,false],[2,11,false],[3,12,true],[3,1,true]])
      assert.equal(run(birds(...args)).state,'covered');
  });
  test('A03 • bases, ações e coeficientes incompatíveis isolados no comparador',()=>{
    const a=run(fixtures.AcheronE0),ex=run(fixtures.AcheronE0EX);
    assert.equal(a.metric.kind,'normalized_100');
    assert.equal(ex.metric.kind,'action_estimate');
    assert.notEqual(a.comparisonKey,ex.comparisonKey);
    const t=structuredClone(fixtures.AcheronE0);
    t.slots[0].exEidolon=true;
    assert.equal(a.comparisonKey,run(t).comparisonKey);
    const m=structuredClone(fixtures.MydeiOde);
    const key=run(m).comparisonKey;
    m.slots[0].eidolon=0;
    assert.notEqual(run(m).comparisonKey,key);
    m.slots[0].deicide=false;
    assert.notEqual(run(m).comparisonKey,key);
  });
  test('EX • disparo de Acheron sem aliado rejeitado',()=>{
    reject(team(slot('1308',{attackType:'ult',exEidolon:true,exProc:true})));
  });
  test('A06 • Suprema da Acheron sozinha 0% vs. solo',()=>{
    const solo=run(team(slot('1308',{attackType:'ult'}))).carry;
    assert.equal(solo.layers.effectiveIndex,solo.soloLayers.effectiveIndex);
    assert.equal(solo.layers.effectiveIndex,1507);
    const withAlly=run(team(slot('1308',{attackType:'ult'}),slot('1106'))).carry;
    assert.equal(withAlly.soloLayers.effectiveIndex,solo.layers.effectiveIndex);
    assert(withAlly.layers.effectiveIndex>solo.layers.effectiveIndex);
  });
  test('A05 • duplicata e quinto slot bloqueados antes de efeitos, save intacto',()=>{
    for(const t of [team(slot('1404'),slot('1303'),slot(1303)),
      team(slot('1404'),slot('1313'),slot('1403'),slot('1409'),slot('1309'))]) {
      const x=reject(t);
      assert(x.slots.every(s=>!s.buffSources.length));
    }
  });
  test('A07 • Cyrene E3 não pode duplicar o vínculo 1141515',()=>{
    const bad=structuredClone(catalog);
    bad.raw.character_ranks['141503'].level_up_skills.push({id:'1141515',num:1});
    assert.equal(verifyEngineIntegrity(bad).valid,false);
    assert.throws(()=>resolveKit(bad,'1415',3),/level_up_skills/);
    assert(evaluateTeam({catalog:bad,team:fixtures.MydeiOde}).blocked);
  });
}
