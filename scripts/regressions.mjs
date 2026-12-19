import assert from 'node:assert/strict';
import { createDefaultTeam, createEmptySlot, evaluateTeam } from '../js/planner-engine.js';
import { formatParameterizedDesc, highlightGameText } from '../js/text-format.js';

export async function regressions(catalog, resolver) {
  let failures = 0, passed = 0;
  function test(label, run) {
    try { run(); console.log('OK', label); passed++; }
    catch (err) { failures++; console.error('FALHA', label, err.stack); }
  }
  const build = (charId, spd = 100, extra = {}) => ({
    ...createEmptySlot(), charId, stats: { spd, atk: 2000, elemDmg: 0, hp: 5000, critDmg: 100 }, ...extra
  });
  const simulate = (...slots) => {
    const team = createDefaultTeam();
    slots.forEach((s, i) => { team.slots[i] = s; });
    return evaluateTeam({ team, catalog });
  };
  const first = (...slots) => simulate(...slots).slots[0];
  const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, x + ' != ' + y);

  test('save antigo sem EX preserva os dados e usa false', () => {
    const team = createDefaultTeam();
    team.slots[0] = { charId: '1507', stats: { spd: 122 }, custom: { saved: 1 } };
    const old = JSON.stringify(team);
    const s = evaluateTeam({ team, catalog }).slots[0];
    assert.equal(s.slot.exEidolon, false);
    assert.equal(s.build.spd, 122);
    assert.equal(s.estimated, true);
    assert.equal(JSON.stringify(team), old);
  });
  test('cone fora do Caminho mantém base, sem passiva ou conflito', () => {
    const a = build('1507', 100, { coneId: '21032', moonBranch: 'atkPct' });
    const b = build('1303', 100, { coneId: '21032', moonBranch: 'atkPct' });
    const s = first(a);
    assert.ok(s.base.atk > first(build('1507')).base.atk);
    assert.equal(s.combat.atk, 2000);
    assert.ok(s.coverage.some(x => x.state === 'inactive' && /Caminho/.test(x.reason)));
    assert.equal(simulate(a,b).conflicts.length, 0);
  });
  test('Cyrene 175 + Ruan Mei nos dois sentidos ativa 180', () => {
    const a = build('1415',175), b = build('1303');
    const x = first(a,b).combat, y = simulate(b,a).slots[1].combat;
    near(x.spd,185.1);
    assert.deepEqual(x,y);
    assert.ok(x.resPen > 0);
  });
  test('Lushaka respeita slot 1', () => {
    const a = build('1507'), b = build('1303',100,{planarId:'317'});
    assert.ok(first(a,b).combat.atk > 2000);
    assert.equal(first(b,a).combat.atk, 2000);
  });
  test('302 testa VEL antes de conceder ATQ', () => {
    for (const spd of [119.99,120,130]) {
      const s = first(build('1507',spd,{planarId:'302'}));
      assert.equal(s.combat.atk > 2000, spd >= 120);
    }
  });
  test('124 usa VEL da ficha em 94.99/95/109.99/110 e inclui Memoespírito', () => {
    for (const [spd, bonus] of [[94.99,32],[95,20],[109.99,20],[110,0]]) {
      const s = first(build('1415',spd,{relic1Id:'124'}));
      near(s.combat.critRate - first(build('1415',spd)).combat.critRate,bonus);
      near(s.memoBonuses.critRate,bonus);
    }
  });
  test('1510 não herda Canção de Robin', () => {
    const h = first(build('1510'));
    assert.equal(h.combat.vuln,0);
    assert.equal(h.combat.dmgBonus,0);
    assert.equal(h.layers.effectiveIndex,null);
  });
  test('1512 Campo 30, pássaros 0/1/2/3, E2 e ramos de ATQ', () => {
    const robin = (birds,eidolon=0,vibes=30) => build('1512',100,{birds,vibes,eidolon,field:birds===3,robinTarget:1});
    for (const [n,v] of [[0,0],[1,8],[2,12],[3,16]]) {
      const s = first(robin(n),build('1507',100,{field:false}));
      near(s.combat.vuln,v);
      near(s.combat.defIgnore,n===3?30:0);
    }
    const a = simulate(robin(3,2,70),build('1510')).slots[1];
    near(a.combat.resPen,18);
    near(a.combat.defIgnore,50);
    near(a.combat.critDmg,245);
    const b = simulate(robin(3),build('1510',100,{stats:{atk:2500}})).slots[1];
    near(b.combat.atk,3900);
    assert.equal(first(robin(3,0,51)).state,'invalid');
  });
  test('Agitação de Robin • bônus pessoal e dos Pássaros, separado da aura', () => {
    const robin = field => build('1512',100,{field,birds:field?3:2,vibes:30,robinTarget:-1});
    const result = simulate(robin(true),build('1507',100,{field:false}));
    near(result.slots[0].combat.dmgBonus,120);
    near(result.slots[0].memoBonuses.dmgBonus,120);
    near(result.slots[1].combat.dmgBonus,0);
    near(first(robin(false)).combat.dmgBonus,0);
  });
  test('1507 E0 e E1 com Campo, E2 bloqueia índice', () => {
    const blade = eidolon => first(build('1507',100,{eidolon,field:true}));
    near(blade(0).combat.defShred,30);
    near(blade(0).combat.vuln,50);
    near(blade(1).combat.resShred,20);
    near(blade(1).layers.totalResPen - blade(0).layers.totalResPen,20);
    assert.equal(blade(0).state,'covered');
    assert.ok(blade(0).layers.effectiveIndex > 0);
    assert.equal(blade(2).state,'partial');
    assert.equal(blade(2).layers.effectiveIndex,null);
    assert.ok(blade(2).coverage.some(x=>x.reason.includes('E2')));
  });
  test('21023 sem aura e 21032 exige cenário, S2 concede 12,5% de ATQ', () => {
    assert.equal(first(build('1001',100,{coneId:'21023'})).combat.atk,2000);
    const a = build('1303',100,{coneId:'21032',superimpose:2});
    assert.equal(first(a).layers.effectiveIndex,null);
    const s = first({...a,moonBranch:'atkPct'});
    assert.equal(s.combat.atk,2000+Math.round(s.base.atk*0.125));
    assert.equal(first({...a,moonBranch:'critDmg'}).combat.critDmg,115);
  });
  test('contadores de Energia e Combustão sem bônus genérico', () => {
    for (const id of ['1308','1408','1407']) {
      const s = first(build(id),build('1303',100,{coneId:'21032',moonBranch:'err'}));
      assert.equal(s.char.maxSp,0);
      assert.equal(s.combat.err,0);
    }
    const f = first(build('1310',100,{combustion:true}));
    near(f.combat.breakVuln,20);
    near(f.combat.vuln,0);
    near(f.combat.breakEffect,f.build.breakEffect);
    near(first(build('1310',100,{combustion:false})).combat.breakVuln,0);
  });
  test('EX independente em E0 e E6, proprietário inválido bloqueado', () => {
    for (const id of ['1204','1213','1308']) for (const eidolon of [0,6]) {
      const s = first(build(id,100,{exEidolon:true,eidolon}));
      assert.equal(s.slot.eidolon,eidolon);
      assert.ok(s.coverage.some(x=>x.state==='partial' && x.reason.includes('EX')));
      assert.equal(s.layers.effectiveIndex,null);
    }
    assert.equal(first(build('1507',100,{exEidolon:true})).state,'invalid');
  });
  test('unbreak, color, marcação desconhecida e parâmetros ausentes', () => {
    const d = formatParameterizedDesc('<unbreak><color=red>#1[f1]%</color></unbreak> #2[i]',[[0.155]]);
    assert.match(d,/15[.,]5/);
    assert.doesNotMatch(d+highlightGameText('<odd>x</odd>\\n#1[i]'), /#\d|unbreak|color=|odd>|odd&amp;|odd&gt;|\\n/);
  });
  test('Ruan Mei, ficha 160 de Quebra mais 20, 32 + 36 de dano', () => {
    const s = first(build('1303',100,{stats:{breakEffect:160,elemDmg:0}}));
    near(s.combat.dmgBonus,68);
  });
  test('repasses não realimentam ATQ da Robin Summeretto', () => {
    const a = build('1512',100,{vibes:30,field:true,birds:3,robinTarget:1});
    const b = build('1510',100,{stats:{atk:2050,critDmg:100}});
    const c = build('1309');
    const s = simulate(a,b,c).slots;
    near(s[0].preConv.atk,2000);
    near(s[1].preConv.atk,2050);
    near(s[1].combat.atk,4106);
  });
  test('modo de ficha e inimigo separam as referências', () => {
    const t = createDefaultTeam();
    t.slots[0] = build('1507');
    const run = () => evaluateTeam({team:t,catalog}).comparisonKey;
    const estimated = run();
    t.slots[0].stats = first(t.slots[0]).build;
    const manual = run();
    assert.ok(manual && estimated && manual!==estimated);
    t.enemy.broken = true;
    assert.notEqual(manual,run());
  });
  test('sem regra, curva isolada ou dado inválido não liberam totais', () => {
    const pending = first(build('1507',100,{coneId:'23043'}));
    near(pending.combat.defShred,30);
    assert.equal(pending.state,'partial');
    assert.equal(first(build('1507',100,{coneId:'99999'})).state,'invalid');
    assert.equal(first(build('1507',100,{planarId:'124'})).state,'invalid');
    assert.equal(first(build('1507',100,{eidolon:7})).state,'invalid');
    assert.equal(first(build('1507',100,{field:'false'})).state,'invalid');
    const result = simulate(build('1507'),build('1510'));
    assert.equal(result.carry.layers.effectiveIndex,null);
    assert.equal(result.comparisonKey,null);
  });
  test('DEF não perde frações em 1512 + 23063', () => {
    near(first(build('1512',100,{coneId:'23063'})).base.def,882);
  });
  test('nomes de peças não expõem marcadores de gênero', () => {
    for (const set of catalog.sets) for (const piece of set.pieces)
      assert.doesNotMatch(piece.name,/\{[MF]#/);
  });
  assert.equal(failures,0);
  console.log(passed,'regressões de combate e texto aprovadas');
}
