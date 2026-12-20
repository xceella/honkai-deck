// Fichas de referência reproduzíveis. Só o preset Mydei usa a conta do app.
import { createDefaultTeam, createMydeiRealTeam } from '../js/planner-engine.js';

export const slot=(charId,options={})=>({charId,eidolon:0,stats:{
  hp:5000,atk:2000,def:900,critRate:50,critDmg:100,breakEffect:100,
  spd:130,err:100,ehr:0,effRes:0,elemDmg:0
},...options});
export const team=(...slots)=>({...createDefaultTeam(),id:'qa',slots:[...slots,...Array.from({length:4-slots.length},()=>({}))]});
const on={state:'on'};
export function lineups() {
  const a=createMydeiRealTeam();
  const mydei=structuredClone(a);
  mydei.slots[2]=slot('1313');
  mydei.slots[0].deicide=false;
  mydei.slots[0].ode=false;
  const phainon=s=>team(slot('1408',{eidolon:2,attackType:'skill',ode:true,flames:15}),
    slot('1313',{eidolon:1}),s,slot('1415',{eidolon:2}));
  const result={
    Mydei:mydei, MydeiOde:a,
    Phainon:phainon(slot('1412',{peerage:true})),
    PhainonRobin:phainon(slot('1512',{field:true,birds:3,vibes:30,robinTarget:0,coneId:'23063',gear:{23063:on}})),
    Castorice:team(slot('1407',{attackType:'skill',eidolon:2,dragonStrike:true,foeHp:50,losses:3}),
      slot('1413'),slot('1403'),slot('1409'))
  };
  for(const e of [0,2]) for(const ex of [false,true]) {
    result['AcheronE'+e+(ex?'EX':'')]=team(slot('1308',{attackType:'ult',eidolon:e,exEidolon:ex,exProc:ex,knots:3}),
      slot('1106'),slot('1218'),slot('1208'));
  }
  for(const eidolon of [0,1,2]) result['MortenaxE'+eidolon]=team(
    slot('1507',{attackType:'follow',eidolon,coneId:'23059',gear:{23059:on}}),
    slot('1309'),slot('1303'),slot('1208'));
  return result;
}

export const expected = {
  "Mydei": 188216,
  "MydeiOde": 1210325,
  "Phainon": 14416,
  "PhainonRobin": 20164,
  "Castorice": 19987,
  "AcheronE0": 9442,
  "AcheronE0EX": 23604,
  "AcheronE2": 10491,
  "AcheronE2EX": 26227,
  "MortenaxE0": 48267,
  "MortenaxE1": 55990,
  "MortenaxE2": 69668
};
