import { ID } from './engine-contract.js?v=33';
import { note, sourceOf } from './coverage.js?v=33';

export const ATTACKS = {
  general:'Geral',basic:'Básico',skill:'Perícia',ult:'Suprema',
  follow:'Ataque Extra',assist:'Assistência',break:'Quebra',superBreak:'Superquebra'
};
const STATIC = {
  HPAddedRatio:['hp','hp'], AttackAddedRatio:['atk','atk'], SpeedAddedRatio:['spd','spd'],
  BaseSpeed:['spd'], SPRatioBase:['err'], CriticalChanceBase:['critRate'],
  CriticalDamageBase:['critDmg'], BreakDamageAddedRatioBase:['breakEffect'],
  StatusProbabilityBase:['ehr'], StatusResistanceBase:['effRes'], HealTakenRatio:['healTaken'],
  QuantumAddedRatio:['elemDmg']
};
const NAMES = {hp:'PV',atk:'ATQ',spd:'VEL',err:'Regeneração de Energia',critRate:'Chance de CRIT',
  critDmg:'Dano CRIT',breakEffect:'Efeito de Quebra',ehr:'Acerto de Efeito',effRes:'RES a Efeito',
  healTaken:'Cura Recebida',elemDmg:'Dano Quântico'};
const precise = value=>Number(value.toFixed(10));
const toPct = value=>precise(value*100);
const inMemory = s=>s.char.path==='Memory';

function params(rule,row) {
  return Object.fromEntries(Object.entries(rule.columns).map(([k,i])=>[k,row[i]]));
}

function controls(s, entry, slots) {
  const { rule:{mechanic:k}, p, config:g } = entry;
  const fields = [];
  const select = (key,label,options)=>fields.push({key,label,options});
  const on = label=>select('state',label,{off:'Inativo',on:'Ativo'});
  const target = (label='Alvo',excludeSelf=false)=>select('target',label,Object.fromEntries(slots
    .filter(t=>t.char && (!excludeSelf || t!==s)).map(t=>[t.index,t.char.displayName])));
  const stacks = label=>select('stacks',label,Array.from({length:p.cap+1},(_,i)=>String(i)));
  const triggers = {
    ensnare:'Enredamento no alvo',eyes:'Perdeu PV',mirror:'Após Suprema',mask:'Máscara',
    omen:'Presságio',purgatory:'Purgatório',melody:'Nova Melodia',mirage:'Miragem Fracassada',
    veil:'Após Suprema',flower:'Flor da Morte',sun:'Sol Escaldante',noctis:'Noctis',fort:'Reduto',
    messenger:'Suprema em aliado',watchmaker:'Suprema em aliado',goddess:'Chuva Suave'
  };
  if (triggers[k]) on(triggers[k]);
  if (k==='moon') select('state','Segredo',{atkPct:'ATQ',critDmg:'Dano CRIT',err:'Reg. de Energia'});
  if (['fright','hymn','sacerdos'].includes(k)) {
    stacks({fright:'Curas',hymn:'Hinos',sacerdos:'Acúmulos de Sacerdos'}[k]);
    if (+g.stacks>0) target();
  }
  if (k==='cadence') {
    select('state','Luzes Noturnas',{song:'Canção',cadence:'Cadência'});
    if (g.state==='song') stacks('Canções');
  }
  if (k==='cornered') select('state','Penalidade',{off:'Nenhuma',exposed:'Desprotegido',cornered:'Encurralado'});
  if (k==='lies') select('state','Penalidades',{off:'Nenhuma',deceit:'Engano',theft:'Roubo',both:'Ambas'});
  if (k==='eternal') select('state','Estados',{off:'Nenhum',empty:'Vazio',verse:'Verso',both:'Ambos'});
  if (k==='blood' && ['skill','ult'].includes(s.slot.attackType))
    select('state','PV efetivamente consumidos',{low:'Até '+p.threshold,high:'Acima de '+p.threshold});
  if (k==='rainbow') {
    on('Após Perícia do Memoespírito');
    select('extra','Dano adicional por PV',{off:'Fora do ataque',on:'Pendente neste ataque'});
  }
  if (k==='forge') select('state','Condição do alvo',{off:'Nenhuma',weak:'Fraqueza implantada',shred:'DEF reduzida',both:'Ambas'});
  if (k==='sail') stacks('Zarpar');
  if (k==='brocade') stacks('Brocado');
  if (k==='engraved') {
    on('Após Perícia em aliado');
    if (g.state==='on') target();
  }
  if (k==='flame') {
    select('state','Início do combate',{auto:'Maior Efeito de Quebra',ally:'Outro aliado iniciou'});
    if(g.state==='ally') target('Iniciador',true);
  }
  if (k==='scholar' && s.slot.attackType==='skill') on('Próxima Perícia após Suprema');
  if (k==='hero' && inMemory(s)) on('Ataque recente do Memoespírito');
  if (k==='world' && s.slot.memoActive) on('Após Básico ou Perícia');
  if (k==='hermit') {
    for (const t of slots.filter(t=>t.char))
      select('shield'+t.index,'Escudo em '+t.char.displayName,{off:'Não',on:'Sim'});
  }
  return fields;
}

// As entradas da UI e a validação usam a mesma lista de escolhas.
export function prepareEquipment(s,slots) {
  const {slot}=s;
  if (!s.char) return;
  if (!['equipped','calculated'].includes(slot.sheetMode) || !Object.hasOwn(ATTACKS,slot.attackType) ||
      typeof slot.memoActive!=='boolean' || typeof slot.hasSummon!=='boolean' ||
      (slot.memoActive && !inMemory(s))) note(s,s.char,'invalid','Modo ou cenário incompatível');
  if (s.coneRule) s.equipment.push({item:s.cone,rule:s.coneRule,rank:slot.superimpose});
  s.equipment.push(...s.setRules);
  for (const entry of s.equipment) {
    const {rule,item,rank,parts}=entry;
    const config = {...slot.gear?.[item.id]};
    if (rule.mechanic==='moon' && !config.state && slot.moonBranch) config.state=slot.moonBranch;
    entry.config=config;
    entry.p=params(rule,rank?item.params[rank-1]:item.numbers);
    entry.staticOnly=parts==='2p' && item.type==='cavern';
    const props=rank ? item.properties[rank-1] : item.properties.slice(0,parts==='4p'?2:1).flat();
    for(const {type,value} of props) {
      const [stat,baseKey]=STATIC[type]??[];
      if (!stat) { note(s,item,'invalid','Propriedade desconhecida '+type); continue; }
      if (type==='BaseSpeed') s.base.spd+=value;
      const use = slot.sheetMode==='calculated' || slot.stats?.[stat]==null;
      const relevant = !(stat==='err' && s.char.maxSp===0) && !(type==='QuantumAddedRatio' && s.char.element!=='Quantum');
      const amount = type==='BaseSpeed' ? value : baseKey ? s.base[baseKey]*value : toPct(value);
      if (use && relevant) s.build[stat]=precise((s.build[stat]??0)+amount);
      const reason = !relevant ? 'Fora do escopo' : use ? 'Somado à ficha' : 'Já na ficha';
      note(s,item,use && relevant?'covered':'inactive',reason+' • '+NAMES[stat]+' '+(type==='BaseSpeed'?value:toPct(value)+'%'));
    }
    if(entry.staticOnly) {
      note(s,item,'inactive','Apenas 2p • sem efeito de 4p');
      continue;
    }
    entry.controls=controls(s,entry,slots);
    entry.ready=true;
    for (const {key,label,options} of entry.controls) {
      const v=config[key];
      if (v==null || v==='') {
        note(s,item,'partial','Selecione • '+label);
        entry.ready=false;
      } else if (!['number','string'].includes(typeof v) || !Object.keys(options).includes(String(v))) {
        note(s,item,'invalid','Opção inválida • '+label);
        entry.ready=false;
      }
    }
  }
}

// Acumulação por efeito e destinatário. Bônus de VEL e PV sempre precedem limiares.
export function applyEquipment(active,slots,conflicts,{addSoloBuff,addTeamBuff,formatEffectText}) {
  const pending = [];
  const limits = [];
  function plan(s,entry) {
    const {item,rule,p,config:g,rank,parts}=entry;
    const k=rule.mechanic;
    const a=s.slot.attackType;
    const memo=s.slot.memoActive;
    const on=g.state==='on';
    const both=g.state==='both';
    const n=Number(g.stacks);
    const t=slots[g.target];
    const label=sourceOf(item)+(rank?' S'+rank:' '+parts);
    const threshold = {
      fleet:'VEL ≥ '+p.threshold,keel:'RES a Efeito ≥ '+p.threshold+'%',bones:'PV ≥ '+p.threshold,
      tree:'VEL ≥ '+p.low+' / '+p.high,poet:'VEL pré-batalha abaixo de '+p.low+' / '+p.high,
      salsotto:'CRIT ≥ '+p.threshold+'% e Ataque Extra ou Suprema',arena:'CRIT ≥ '+p.threshold+'% e Básico ou Perícia'
    }[k];
    const context = entry.controls.map(({key,label,options})=>label+' • '+options[g[key]]);
    if (threshold) context.push(threshold);
    const prefix=[rank?'S'+rank:parts,...context].join(' · ');
    const status=(state,why)=>note(s,item,state,prefix+' • '+why);
    const disabled=why=>status('inactive',why);
    const add=(target,stat,value,key=rule.stackKey,scope='team',cap=null)=>{
      if(!value || !target || !active.includes(target)) return;
      pending.push({s,target,stat,value:precise(value),key,scope,cap,n,rank:rank??0,label,item,status});
    };
    const self=(stat,value)=>add(s,stat,value,null,'solo');
    const pair=(stat,value)=>{
      self(stat,value);
      if (inMemory(s)) add(s,stat,value,null,'memo');
    };
    const team=(stat,value,key=rule.stackKey)=>active.forEach(x=>add(x,stat,value,key,'aura'));
    const pct=toPct;
    const count=pending.length;
    switch(k) {
      case 'ensnare': if(on) team('defShred',pct(p.defShred)); break;
      case 'wildfire': return disabled('Proteção e cura fora do índice ofensivo');
      case 'moon': team(g.state,pct(p[g.state]),rule.stackKey+'_'+g.state); break;
      case 'eyes': if(on) team('dmgBonus',pct(p.damage)); break;
      case 'fright': if(n) add(t,'atkPct',pct(n*p.attack),k,'team',p.cap); break;
      case 'mirror': if(on) team('dmgBonus',pct(p.damage)); break;
      case 'mask':
        if(on) for(const x of active) if(x!==s) {
          add(x,'critRate',pct(p.chance),rule.stackKey,'aura');
          add(x,'critDmg',pct(p.teamCrit),rule.stackKey,'aura');
        }
        break;
      case 'cadence':
        if(g.state==='cadence') {self('atkPct',pct(p.attack)); team('dmgBonus',pct(p.damage));}
        else self('err',pct(n*p.err));
        break;
      case 'cornered':
        if(g.state!=='off') team('vuln',pct(p.exposed+(g.state==='cornered'?p.cornered:0)));
        break;
      case 'hymn': if(n) add(t,'dmgBonus',pct(n*p.damage),k,'team',p.cap); break;
      case 'omen': if(on) team('critDmg',pct(p.teamCrit)); break;
      case 'blood':
        if(['skill','ult'].includes(a)) self('dmgBonus',pct(p.damage+(g.state==='high'?p.extra:0)));
        break;
      case 'rainbow':
        if(on) team('vuln',pct(p.vulnerability));
        if(g.extra==='on') status('partial','Dano Adicional do Memoespírito por PV consumidos');
        break;
      case 'lies':
        if(both || g.state==='deceit') team('defShred',pct(p.deceit),'lies_deceit');
        if(both || g.state==='theft') {
          if(s.combat.spd>=p.threshold) team('defShred',pct(p.theft),'lies_theft');
          else disabled('Roubo exige '+p.threshold+' VEL em combate');
        }
        break;
      case 'eternal': {
        const factor=both?1+p.amplification:1;
        if(both || g.state==='empty') team('vuln',pct(p.empty*factor));
        if(both || g.state==='verse') team('critDmg',pct(p.verse*factor));
        break;
      }
      case 'purgatory':
        if(on) {
          team('critReceived',pct(p.received));
          self('critReceived',pct(p.own));
        }
        break;
      case 'melody': if(on) team('spdPct',pct(p.speed)); break;
      case 'sail':
        self('defIgnore',pct(p.ignore));
        if(a==='assist') self('dmgBonus',pct(n*p.assist));
        if(a==='ult' && n>=p.min) self('dmgBonus',pct(n*p.ultimate));
        break;
      case 'mirage': if(on) self('dmgBonus',pct(p.damage+(a==='ult'?p.ultimate:0))); break;
      case 'brocade':
        pair('critDmg',pct(n*p.critDmg));
        if(n===p.cap && a==='basic') self('dmgBonus',pct(n*p.basic));
        break;
      case 'veil': if(on && ['skill','ult'].includes(a)) self('dmgBonus',pct(p.damage)); break;
      case 'flower': if(on) pair('defIgnore',pct(p.ignore)); break;
      case 'forge':
        if(both || g.state==='weak') self('dmgBonus',pct(p.damage));
        if(both || g.state==='shred') team('defShred',pct(p.shred));
        break;
      case 'sun':
        self('defIgnore',pct(p.ignore));
        if(on) self('dmgBonus',pct(p.damage));
        break;
      case 'engraved': if(on && t?.slot.attackType==='skill') add(t,'dmgBonus',pct(p.damage)); break;
      case 'noctis':
        if(on) {
          for(const x of active.filter(inMemory)) add(x,'defIgnore',pct(p.ignore),rule.stackKey,'memo');
          pair('dmgBonus',pct(p.damage));
        }
        break;
      case 'flame': {
        const others=active.filter(x=>x!==s).sort((x,y)=>y.combat.breakEffect-x.combat.breakEffect);
        const ally=g.state==='ally'?t:others[0];
        if(g.state==='auto' && others.length>1 && others[0].combat.breakEffect===others[1].combat.breakEffect)
          return status('partial','Empate no maior Efeito de Quebra • iniciador incerto');
        add(s,'breakDmg',pct(p.damage));
        add(ally,'breakDmg',pct(p.damage));
        disabled('Dano de Quebra separado do índice geral');
        break;
      }
      case 'fort':
        if(on) for(const x of active) {
          add(x,'dmgBonus',pct(p.damage+(x.slot.hasSummon || x.slot.memoActive?p.extra:0)));
          if(x.slot.memoActive) add(x,'dmgBonus',pct(p.damage),rule.stackKey,'memo');
        }
        break;
      case 'messenger': if(on) team('spdPct',p.speed); break;
      case 'watchmaker': if(on) team('breakEffect',p.breakEffect); break;
      case 'sacerdos': if(n) add(t,'critDmg',n*p.critDmg,k,'team',p.cap); break;
      case 'scholar':
        if(['skill','ult'].includes(a)) self('dmgBonus',p.damage+(a==='skill' && on?p.extra:0));
        break;
      case 'hero':
        if(memo) self('spdPct',p.speed);
        if(on) pair('critDmg',p.critDmg);
        break;
      case 'poet': {
        const cr=s.build.spd<p.high?p.maxCrit:s.build.spd<p.low?p.critRate:0;
        pair('critRate',cr);
        break;
      }
      case 'goddess':
        if(on) {self('spdPct',p.speed);team('critDmg',p.critDmg);}
        break;
      case 'world':
        if(on && memo) {pair('hpPct',p.hpPct);team('dmgBonus',p.damage);}
        break;
      case 'hermit':
        for(const x of active) if(g['shield'+x.index]==='on') add(x,'critDmg',p.critDmg);
        disabled('Intensidade de Escudo fora do índice ofensivo');
        break;
      case 'glamoth':
        self('dmgBonus',s.combat.spd>=p.high?p.maxDamage:s.combat.spd>=p.low?p.damage:0);
        break;
      case 'cosmos':
        if (s.char.maxSp>=p.threshold)
          self('dmgBonus',Math.min(p.cap,Math.floor((s.char.maxSp-p.threshold)/p.step)*p.damage));
        break;
      case 'cavalry':
        if (['break','superBreak'].includes(a) && s.combat.breakEffect>=p.threshold) {
          const ignore=p.ignore+(a==='superBreak' && s.combat.breakEffect>=p.superThreshold?p.extra:0);
          s.attack.defIgnore+=ignore;
          return status('covered','Ignorar DEF +'+ignore+'% • '+ATTACKS[a]);
        }
        break;
      case 'fleet': if(s.combat.spd>=p.threshold) team('atkPct',p.attack); break;
      case 'salsotto':
        if(s.combat.critRate>=p.threshold && ['follow','ult'].includes(a)) self('dmgBonus',p.damage);
        break;
      case 'arena':
        if(s.combat.critRate>=p.threshold && ['basic','skill'].includes(a)) self('dmgBonus',p.damage);
        break;
      case 'keel': if(s.combat.effRes>=p.threshold) team('critDmg',p.critDmg); break;
      case 'lushaka': if(s.index!==0) add(slots[0],'atkPct',p.attack); break;
      case 'bones': if(s.combat.hp>=p.threshold) pair('critDmg',p.critDmg); break;
      case 'tree':
        pair('healing',s.combat.spd>=p.high?p.maxHeal:s.combat.spd>=p.low?p.healing:0);
        break;
      case 'amphoreus': if(memo) team('spdPct',p.speed); break;
      default: return status('invalid','Mecânica sem executor');
    }
    if(pending.length===count) disabled(rule.engineNote+' • condição inativa ou ataque fora do escopo');
  }

  const seen = new Set();
  function flush() {
    const groups=new Map();
    for(const effect of pending.splice(0)) {
      const {key,scope,target,stat}=effect;
      const id=key ? [key,scope,target.index,stat].join('/') : Symbol();
      if(!groups.has(id)) groups.set(id,[]);
      groups.get(id).push(effect);
    }
    for(const group of groups.values()) {
      group.sort((a,b)=>b.rank-a.rank);
      const {cap,key,item}=group[0];
      const over=cap && group.reduce((total,e)=>total+e.n,0)>cap;
      const uncertain=key?.startsWith('lies_') && group.some(e=>e.value!==group[0].value);
      if(over || uncertain) {
        for(const e of group) e.status('partial',over?'Acúmulos acima do limite compartilhado':'Indique apenas a instância mais recente de cada penalidade');
        continue;
      }
      if(!cap && group.length>1) {
        if(!seen.has(key)) conflicts.push({type:item.path?'cone':'relic',label:item.name,
          message:sourceOf(item)+' • efeito não acumulável, uma instância ativa por alvo.'});
        seen.add(key);
        for(const loser of group.slice(1)) loser.status('inactive','Efeito duplicado • não acumula');
        group.length=1;
      }
      for (const {target,s,scope,stat,value,label,status,key} of group) {
        if(scope==='memo') target.memoBonuses[stat]=precise((target.memoBonuses[stat]??0)+value);
        else if(scope==='solo') addSoloBuff(target,stat,value,label);
        else addTeamBuff(target,stat,value,label,sourceOf(s.char),scope==='aura' || (s.char.id===ID.sunday && ['hymn','sacerdos'].includes(key)));
        const dest=scope==='memo'?'Memoespírito de '+target.char.displayName:target.char.displayName;
        status('covered',dest+' • '+formatEffectText(stat,value));
      }
    }
  }
  for (const s of active) for(const entry of s.equipment.filter(x=>x.ready)) {
    if(['glamoth','cavalry','fleet','keel','bones','tree','salsotto','arena','lies','flame'].includes(entry.rule.mechanic))
      limits.push([s,entry]);
    else plan(s,entry);
  }
  flush();
  const final=[];
  for(const [s,entry] of limits) {
    const k=entry.rule.mechanic;
    // CRIT pode mudar com os repasses. PV já suficientes liberam Ossos agora.
    if (k==='cavalry' || k==='salsotto' || k==='arena' || (k==='bones' && s.combat.hp<entry.p.threshold))
      final.push([s,entry]);
    else plan(s,entry);
  }
  flush();
  return () => {
    for (const [s,entry] of final) plan(s,entry);
    flush();
  };
}
