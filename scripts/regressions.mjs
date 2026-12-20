import { goldens } from './goldens.mjs';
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
      near(s.memoBonuses.critRate,50+bonus);
      near(s.memoBonuses.critRate-first(build('1415',spd)).memoBonuses.critRate,bonus);
    }
  });
  test('1510 não herda Canção de Robin', () => {
    const h = first(build('1510'));
    assert.equal(h.combat.vuln,0);
    assert.equal(h.combat.dmgBonus,0);
    assert.equal(h.layers.effectiveIndex,null);
  });
  test('1512 Campo 30, pássaros 0/1/2/3, E2 e ramos de ATQ', () => {
    const robin = (birds,eidolon=0,vibes=[0,5,6,30][birds]) => build('1512',100,{birds,vibes,eidolon,field:birds===3,robinTarget:1});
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
    const robin = field => build('1512',100,{field,birds:field?3:2,vibes:field?30:8,robinTarget:-1});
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
    near(s.combat.atk,2000+s.base.atk*0.125);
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
    near(f.combat.breakEffect,f.build.breakEffect+25+16);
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
  const gear = (charId,coneId,config,superimpose=1,extra={}) =>
    build(charId,100,{coneId,superimpose,gear:{[coneId]:config},...extra});
  test('S1–S5 • Hino usa coluna 1 e teto 2, sem vazar ao portador', () => {
    for (const [i,n] of [45,51.75,58.5,65.25,72].entries()) {
      const pair = simulate(gear('1303','23034',{stacks:3,target:1},i+1),build('1510'));
      near(pair.slots[1].combat.dmgBonus - pair.slots[0].combat.dmgBonus,n);
    }
    assert.equal(first(gear('1303','23034',{stacks:4,target:0})).state,'invalid');
  });
  test('S1–S5 • Engano e Roubo, VEL 169,99 e 170', () => {
    for (const [i,n] of [24,27,30,33,36].entries()) {
      const run = spd=>first(gear('1507','23043',{state:'both'},i+1,{field:false,stats:{spd}}));
      near(run(170).combat.defShred,n);
      near(run(169.99).combat.defShred,n*2/3);
    }
  });
  test('S1–S5 • Vazio + Verso, isolados em S2', () => {
    const run = (s,state) => first(gear('1512','23052',{state},s,{robinTarget:-1})).combat;
    for (const [i,n] of [16,19.8,23.8,28,32.4].entries()) {
      near(run(i+1,'both').vuln,n);
      near(run(i+1,'both').critDmg-100,[25.6,31.35,37.4,43.75,50.4][i]);
    }
    near(run(2,'empty').vuln,12);
    near(run(2,'empty').critDmg,100);
    near(run(2,'verse').critDmg,119);
    near(run(2,'verse').vuln,0);
  });
  test('4p, 2p+2p e planar • estáticos entram uma vez por origem', () => {
    for(const sheetMode of ['equipped','calculated']) {
      const a = first(build('1507',100,{sheetMode,relic1Id:'114',relic2Id:'114',planarId:'320'}));
      near(a.build.spd,100+(sheetMode==='equipped'?0:.12*a.base.spd));
      const b = first(build('1507',100,{sheetMode,relic1Id:'114',relic2Id:'121',planarId:'319'}));
      near(b.build.spd,100+(sheetMode==='equipped'?0:.12*b.base.spd));
      near(b.build.hp,5000+(sheetMode==='equipped'?0:.12*b.base.hp));
    }
  });
  test('Cerydra e Hyacine naturais em 105%, crítico limitado', () => {
    for (const id of ['1412','1409']) {
      const a=first(build(id,100,{stats:{critRate:5}}));
      near(a.combat.critRate,105);
      assert(a.critCappedNatural && !a.warnings.some(t=>t.includes('desperdiçado')));
    }
  });
  test('Mydei + 23039, PV base sem truncar', () => {
    near(first(build('1404',100,{coneId:'23039'})).base.hp,2928.24);
  });
  const on={state:'on'};
  test('23026 • Cadência pessoal e equipe, Canção exclusiva, S1–S5', () => {
    for(let rank=1;rank<=5;rank++) {
      const [err,cap,damage,atk]=catalog.conesMap.get('23026').params[rank-1];
      const x=simulate(gear('1009','23026',{state:'cadence'},rank),build('1510')).slots;
      near(x[0].combat.atk,2000+x[0].base.atk*atk);
      near(x[1].combat.atk,2000);
      near(x[1].combat.dmgBonus,100*damage);
      const y=first(gear('1009','23026',{state:'song',stacks:cap},rank));
      near(y.combat.err-y.build.err,100*err*cap);
      near(y.combat.dmgBonus,0);
    }
  });
  test('assinaturas 23059, 23063, 23019 • 5 sobreposições, alvos e pré-conversão', () => {
    for(let r=1;r<=5;r++) {
      const trio=simulate(gear('1507','23059',on,r),gear('1512','23063',on,r,{robinTarget:-1}),gear('1303','23019',on,r,{stats:{breakEffect:160}}));
      assert(!trio.blocked);
      const [b,m]=trio.slots;
      const c=id=>catalog.conesMap.get(id).params[r-1];
      near(b.combat.critReceived,100*(c('23059')[3]+c('23059')[4]));
      near(m.combat.critReceived,100*c('23059')[3]);
      near(b.preConv.critDmg,160);
      near(b.combat.spd,100+b.base.spd*(.1+c('23063')[2]));
      near(b.combat.dmgBonus,125+32+36+100*c('23019')[1]);
    }
    near(first(build('1512')).base.def,485.1);
    near(catalog.conesMap.get('23063').stats80.def,396.9);
  });
  test('21015, 23011, 23017, 23021, 23029, 23038, 23039 e 23042 • escopo e condições', () => {
    near(first(gear('1004','21015',on)).combat.defShred,12);
    near(first(gear('1001','23011',on)).combat.dmgBonus,9);
    const x=simulate(gear('1105','23017',{stacks:5,target:1}),build('1510')).slots;
    near(x[0].combat.atk,2000);
    near(x[1].combat.atk,2000+.12*x[1].base.atk);
    const mask=simulate(gear('1009','23021',on),build('1510')).slots;
    near(mask[0].combat.critDmg,100);
    near(mask[1].combat.critDmg,128);
    near(first(gear('1004','23029',{state:'cornered'})).combat.vuln,24);
    near(first(gear('1009','23038',on)).combat.critDmg,148);
    for (const [state,n] of [['low',30],['high',60]])
      near(first(gear('1008','23039',{state},1,{attackType:'skill'})).combat.dmgBonus,n);
    near(first(gear('1402','23042',{state:'on',extra:'off'})).combat.vuln,18);
    assert(first(gear('1512','23042',{state:'on',extra:'on'},1,{robinTarget:-1})).state==='partial');
  });
  test('lote prioritário • 23060, 23024, 23036, 23037, 23040 e 23041', () => {
    const run=(owner,id,config,attackType)=>first(gear(owner,id,config,1,{attackType}));
    near(run('1510','23060',{stacks:3},'assist').combat.dmgBonus,60);
    near(run('1510','23060',{stacks:2},'ult').combat.dmgBonus,0);
    near(run('1510','23060',{stacks:3},'ult').combat.defIgnore,32);
    near(run('1004','23024',on,'ult').combat.dmgBonus,48);
    const b=run('1402','23036',{stacks:6},'basic');
    near(b.combat.dmgBonus,54);
    near(b.memoBonuses.critDmg,54);
    near(b.base.spd,first(build('1402')).base.spd+12);
    near(run('1401','23037',on,'skill').combat.dmgBonus,60);
    near(run('1510','23037',on,'basic').combat.dmgBonus,0);
    near(run('1402','23040',on).memoBonuses.defIgnore,30);
    near(run('1510','23041',{state:'both'}).combat.defShred,12);
    near(run('1510','23041',{state:'both'}).combat.dmgBonus,60);
  });
  test('lote prioritário • 23044, 23048, 23049, 23050, 23051', () => {
    near(first(gear('1008','23044',on)).combat.dmgBonus,60);
    const pair=simulate(gear('1009','23048',{state:'on',target:1}),build('1401',100,{attackType:'skill'})).slots;
    near(pair[0].combat.dmgBonus,0);
    near(pair[1].combat.dmgBonus,54);
    const noctis=first(gear('1402','23049',on));
    near(noctis.memoBonuses.defIgnore,20);
    near(noctis.combat.defIgnore,0);
    near(noctis.combat.dmgBonus,30);
    const flame=simulate(gear('1004','23050',{state:'auto'}),build('1510',100,{stats:{breakEffect:10}}),
      build('1001',100,{stats:{breakEffect:20}})).slots;
    assert.deepEqual(flame.slice(0,3).map(s=>s.combat.breakDmg),[32,0,32]);
    const fort=simulate(gear('1001','23051',on),build('1402',100,{memoActive:true})).slots;
    near(fort[0].combat.dmgBonus,24);
    near(fort[1].combat.dmgBonus,36);
  });
  test('estáticos S1–S5, cone incompatível e assinatura não auditada', () => {
    for(let r=1;r<=5;r++) {
      const a=first(gear('1507','23059',on,r,{sheetMode:'calculated'}));
      near(a.build.hp,5000+a.base.hp*catalog.conesMap.get('23059').properties[r-1][0].value);
      near(first(gear('1507','23059',on,r)).build.hp,5000);
      near(first(gear('1507','23063',on,r,{sheetMode:'calculated'})).build.hp,5000);
    }
    assert.equal(first(build('1507',100,{coneId:'23006'})).state,'partial');
    const p=first(build('1507',100,{relic1Id:'124',sheetMode:'calculated',field:false}));
    near(p.build.spd,100-.08*p.base.spd);
    near(p.combat.critRate-p.build.critRate,32);
  });
  test('310, 319 e 320 • limites inclusivos, cura e Memoespírito', () => {
    const run=(planarId,stats)=>first(build('1402',100,{planarId,stats}));
    for (const effRes of [29.99,30]) {
      const s=run('310',{effRes});
      near(s.combat.critDmg-s.build.critDmg,effRes>=30?10:0);
    }
    for(const hp of [4999.99,5000]) {
      const s=run('319',{hp});
      near(s.combat.critDmg-s.build.critDmg,hp>=5000?28:0);
      near(s.memoBonuses.critDmg,hp>=5000?28:0);
    }
    for(const [spd,n] of [[134.99,0],[135,12],[179.99,12],[180,20]]) {
      const s=run('320',{spd});
      near(s.combat.healing,n);
      near(s.memoBonuses.healing??0,n);
    }
  });
  test('122, 306, 309 • ataque compatível e CRIT em combate', () => {
    const run=(id,attackType,critRate,state)=>first(build(attackType==='follow'?'1005':'1401',100,{
      [id==='122'?'relic1Id':'planarId']:id,attackType,stats:{critRate,elemDmg:0},gear:{[id]:{state}}
    })).combat.dmgBonus;
    for(const id of ['122','306','309']) near(run(id,'general',100),0);
    near(run('122','skill',0,'on'),45);
    near(run('122','ult',0),20);
    near(run('306','follow',49.99),0);
    near(run('306','ult',50),15);
    near(run('309','basic',69.99),0);
    near(run('309','skill',70),20);
    near(run('309','ult',100),0);
  });
  test('114, 118, 121, 123, 125, 127, 128, 323 • alvos e escopo', () => {
    const relic=(id,g=on)=>build('1402',100,{relic1Id:id,gear:{[id]:g},memoActive:true});
    const s=first(relic('114'));
    near(s.combat.spd,100+.12*s.base.spd);
    const w=first(relic('118'));
    near(w.combat.breakEffect-w.build.breakEffect,30);
    near(first(relic('121',{stacks:2,target:0})).combat.critDmg,136);
    near(first(relic('123')).memoBonuses.critDmg,30);
    near(first(relic('125')).combat.critDmg,115);
    near(first(relic('127')).memoBonuses.hpPct,24);
    near(first(relic('128',{shield0:'on'})).combat.critDmg,115);
    near(first(build('1402',100,{memoActive:true,planarId:'323'})).combat.spd,100+.08*s.base.spd);
  });
  test('conflitos • inativo não vence, limiar após VEL, ataque e modo isolam comparação', () => {
    const ca=gear('1004','21015',on,1);
    const cb=gear('1005','21015',{state:'off'},5);
    near(first(ca,cb).combat.defShred,12);
    const cc=gear('1005','21015',on,5);
    near(first(ca,cc).combat.defShred,16);
    assert.equal(simulate(ca,cc).conflicts.length,1);
    const f=build('1507',110,{planarId:'302'});
    const m=build('1510',100,{relic1Id:'114',gear:{114:on}});
    assert(first(f,m).combat.atk>2000);
    const id=simulate(f).comparisonKey;
    for(const extra of [{sheetMode:'calculated'},{attackType:'ult'}])
      assert.notEqual(id,simulate({...f,...extra}).comparisonKey);
  });
  test('limiares de CRIT e PV reagem a conversões sem realimentar preConv',()=>{
    const a=first(build('1404',100,{planarId:'319',stats:{hp:4000,critDmg:110}}));
    near(a.combat.critDmg,138);
    near(a.preConv.critDmg,110);
    const b=first(build('1404',100,{planarId:'309',attackType:'skill',stats:{hp:8000,critRate:30,elemDmg:0}}));
    near(b.combat.dmgBonus,20);
    const c=first(build('1507',100,{stats:{critRate:100}}));
    near(c.layers.effCritRate,100);
  });
  test('cobertura das 140 combinações de cone e rank, validação e caminhos',()=>{
    const configs={
      ensnare:on,eyes:on,mirror:on,mask:on,omen:on,purgatory:on,melody:on,moon:{state:'atkPct'},
      mirage:on,veil:on,flower:on,sun:on,noctis:on,fort:on,fright:{stacks:2,target:1},
      hymn:{stacks:1,target:1},cadence:{state:'cadence'},cornered:{state:'cornered'},
      lies:{state:'both'},eternal:{state:'both'},blood:{state:'high'},rainbow:{state:'on',extra:'off'},
      forge:{state:'both'},sail:{stacks:3},brocade:{stacks:6},engraved:{state:'on',target:1},flame:{state:'auto'}
    };
    let num=0;
    for(const item of Object.values(catalog.rules.cones)) {
      const owner={Warrior:'1008',Warlock:'1004',Knight:'1001',Mage:'1003',Shaman:'1009',
        Memory:'1402',Priest:'1105'}[item.expectedPath];
      for(let rank=1;rank<=5;rank++) {
        const slot=gear(owner,item.id,configs[item.mechanic],rank,{sheetMode:'calculated',attackType:owner==='1402'?'basic':'skill'});
        const s=first(slot,build('1401',100,{attackType:'skill'}));
        const events=s.coverage.filter(x=>x.id===item.id);
        assert(events.length && events.every(x=>x.state==='covered' || x.state==='inactive'),item.id);
        assert(Object.values(s.combat).every(Number.isFinite),item.id);
        const wrong=first({...slot,charId:owner==='1001'?'1008':'1001'});
        assert(!wrong.coneRule && !wrong.equipment.length);
        num++;
      }
    }
    assert.equal(num,140);
  });
  test('cenários pendentes, opção inválida, degraus, Hino zero e 23043 após Ruan Mei',()=>{
    const a=first(gear('1303','23034',{stacks:0}));
    assert.equal(a.state,'covered');
    assert.equal(first(gear('1507','23059',{state:'ausente'})).state,'invalid');
    assert.equal(first(build('1507',100,{coneId:'23059'})).state,'partial');
    const b=first(gear('1507','23043',{state:'both'},1,{stats:{spd:169},field:false}),build('1303'));
    near(b.combat.defShred,24);
    const c=first(build('1402',110,{relic1Id:'124',sheetMode:'calculated'}),build('1303'));
    near(c.memoBonuses.critRate,20);
    assert(c.combat.spd>=110 && c.build.spd<110);
    assert.equal(first(build('1507',100,{relic1Id:'120'})).state,'partial');
  });
  assert.equal(failures,0);
  goldens(catalog);
  console.log(passed,'regressões de combate e texto aprovadas');
}
