import { ID, EX_MATERIAL, ODE } from './engine-contract.js?v=33';
import { EX_REVIEW } from './ex-review.js?v=33';
import { note, sourceOf } from './coverage.js?v=33';

// Limite auditado para o índice de uma ação. Eventos de rotação ficam discriminados.
export const RANGE = {
  [ID.mydei]:6, [ID.phainon]:3, [ID.castorice]:3, [ID.cyrene]:5, [ID.tribbie]:5,
  [ID.hyacine]:3, [ID.cerydra]:3, [ID.evernight]:0, [ID.danhengpt]:0, [ID.aglaea]:0,
  [ID.anaxa]:0, [ID.cipher]:0, [ID.hysilens]:0, [ID.playergirl4]:6,
  [ID.sunday]:5, [ID.robin]:3, [ID.bronya]:3, [ID.sparkle]:6, [ID.acheron]:3,
  [ID.kafka]:0, [ID.blackswan]:0, [ID.huohuo]:0, [ID.sam]:0, [ID.ruanmei]:6,
  [ID.himekonova]:0, [ID.robinsummeretto]:0, [ID.mortenaxblade]:3,
  [ID.dahlia]:0, [ID.pela]:0, [ID.jiaoqiu]:0, [ID.fugue]:0, [ID.fuxuan]:0, [ID.theherta]:0
};
// Chave, rótulo, hipótese da fotografia, limite inclusive (para contagens).
const cases = {
  [ID.playergirl4]:[['demiHp','PV do Demiurgo antes de repasses',0,999999],['demiCrit','CRIT do Demiurgo antes de repasses (%)',0,999]],
  [ID.cipher]:[['patron','Alvo é o Patrono',true]],
  [ID.mydei]:[['vengeance','Vingança',true],['deicide','Deicida da Ode (Perícia)',false]],
  [ID.phainon]:[['transformed','Khaslana',true],['targeted','Alvo de aliado',true],['protected','Cura ou escudo',false],
    ['returns','Transformações encerradas (até 1)',0,1],['ignition','Ignição Eterna',true],['flames','Chamas Primordiais',12,30]],
  [ID.castorice]:[['halfHp','PV ≥ 50%',true],['losses','Perdas de PV',0,3],['dragonStrike','Garraespectral aprimorada',false],['foeHp','PV do inimigo (%)',100,100]],
  [ID.mortenaxblade]:[['aboveOneHp','PV atuais acima de 1',true]],
  [ID.tribbie]:[['extras','Ataques Extras recentes',0,3],['primaryHit','Alvo único do Campo (E1)',false]],
  [ID.hyacine]:[['afterRain','Depois da Chuva',true],['loss','Aliado perdeu PV (E2)',false],['heals','Curas para Ikinha',0,3]],
  [ID.cerydra]:[['peerage','Pariato no Carry',false]],
  [ID.evernight]:[['enigma','Enigma Mais Sombrio',true],['lostHp','Perdeu PV após habilidade',true]],
  [ID.aglaea]:[['stance','Postura Suprema',false],['threads','Acúmulos da Confeccionadora',0,6],['seamSpeed','VEL da Confeccionadora',0,1500]],
  [ID.anaxa]:[['weaknesses','Fraquezas do alvo',0,7],['foes','Inimigos atacáveis',1,5],['knowledge','Conhecimento Verdadeiro',false]],
  [ID.acheron]:[['knots','Acúmulos do rastro',0,3],['debuffed','Alvo com penalidade (E1)',true]],
  [ID.sparkle]:[['fiction','Ficção',3,3],['cipher','Criptografia',true]],
  [ID.bronya]:[['acted','Após ação do Carry (E2)',false]],
  [ID.himekonova]:[['signal','Semáforo da Navegadora',false],['protocolOff','Sem Assistência nem protocolo',false]],
  [ID.ruanmei]:[['recentBreak','Quebra nos últimos 3 turnos (E4)',false]],
  [ID.jiaoqiu]:[['ash','Acúmulos da penalidade',5,5]],
  [ID.fugue]:[['breaks','Quebras recentes',0,2]],
  [ID.theherta]:[['interpretation','42 de Interpretação',false]],
  [ID.pela]:[['dispel','Após dissipar melhoria',false]],
  [ID.blackswan]:[['epiphany','Epifania',true]]
};

const exField=id=>id===ID.acheron?['exProc','Golpe EX após Nó Rubro (Suprema)',false]:['exWindow','Janela de Dano EX',false];

export function scenarioFields(id, slots, slot) {
  const fields=[...(cases[id]??[])];
  if (slot.exEidolon && EX_MATERIAL[id]) fields.push(exField(id));
  if (slots.some(t=>t.charId===ID.cyrene)) {
    fields.push(['ode','Recebeu a Ode de Cyrene',false]);
    return fields;
  }
  return fields.filter(([key])=>!['demiHp','demiCrit','knowledge','patron','ignition','flames'].includes(key));
}

const pct=value=>value*100;
const steps=(value,min,step)=>Math.max(0,Math.floor((value-min)/step+1e-9));
const isBreak=s=>['break','superBreak'].includes(s.slot.attackType);
const memo=(s,k,v)=>{s.memoBonuses[k]=(s.memoBonuses[k]??0)+v;};

// Cada leitura é restrita ao espaço de nomes e ao titular da variante selecionada.
function row(s,id,tree=false) {
  const skill=s.kit.bySkill[id];
  const values=tree?s.kit.byNode[id]?.params?.[0]:skill?.row;
  if (!values?.length || !values.every(Number.isFinite)) throw new Error('Linha inválida ['+id+']');
  const label='['+id+'] '+(tree?'Rastro':skill.name+' Nv. '+skill.level);
  s.references.add(label);
  return values;
}

export function applyCharacters(active, slots, carry, enemy, odes, {addSoloBuff,addTeamBuff,applyGear,formatEffectText}) {
  const count=path=>active.filter(s=>s.char.path===path).length;
  const deferred=[], conversions=[];
  const aura=(s,k,v,why)=>active.forEach(t=>addTeamBuff(t,k,v,why,sourceOf(s.char),true));
  const hit=(s,t,k,v,why)=>{
    if (!v || !t) return;
    t.attack[k]+=v;
    note(t,s.char,'covered',why+' • só neste ataque • '+formatEffectText(k,v));
  };
  const follow=t=>t.slot.attackType==='follow' || t.actions.converted;
  const cyrene=active.find(s=>s.char.id===ID.cyrene);
  const recipients=cyrene ? active.filter(t=>t.slot.ode) : [];
  for(const s of active) {
    const {char,slot:q,kit}=s;
    const {id}=char, e=q.eidolon, a=q.attackType;
    const own=(k,v,label)=>addSoloBuff(s,k,v,label);
    const give=(t,k,v,label)=>addTeamBuff(t,k,v,label,sourceOf(char));
    const team=(k,v,label)=>aura(s,k,v,label);
    const info=(reason,state='inactive')=>note(s,char,state,reason);
    const skill=n=>row(s,n);
    const trace=n=>row(s,n,true);
    const target=carry;
    const outside=reason=>info(reason,'partial');
    if (q.exEidolon) {
      const ex=EX_REVIEW.effects[id];
      if(id===ID.acheron) {
        if (a==='general') outside('EX • escolha o tipo do ataque');
        else if (q.exProc) {
          s.attack.coefficient=ex.area/100;
          s.action={id:'EX-'+id,label:'EX de Acheron • área por alvo, com O Abismo • sem 6 ricochetes de 80%',scope:'area',coefficients:[s.attack.coefficient]};
          info('Exceção editorial 4.7 • EX em área '+ex.area+'% de ATQ • '+ex.hits+' ricochetes de '+ex.bounce+'% excluídos do alvo individual','covered');
        } else info('EX • sem disparo neste ataque. Frequência e recursos fora do índice');
      } else {
        if(q.exWindow) own('dmgBonus',ex.damage,'EX • janela ativa');
        outside('EX • ações adicionais e kit base sem índice auditado');
      }
    }
    if(kit.assumed && !(id in RANGE)) info('Save sem variante • adotado Novaflare');
    if (!(id in RANGE) || kit.variant==='legacy') {
      outside('Kit '+kit.variant+' sem migração • E'+e);
      continue;
    }
    if(e>RANGE[id]) outside('E'+(RANGE[id]+1)+'–E'+e+' sem cobertura integral');
    if (kit.skills.some(x=>x.pending)) outside('Nível pendente • '+kit.skills.filter(x=>x.pending).map(x=>x.id).join(', '));
    if(e && e<=RANGE[id]) info('Eidolons ativos • '+kit.ranks.slice(0,e).map(r=>'['+r.id+'] E'+r.rank).join(', '),'covered');
    const stamp=kit.variant==='novaflare'?'Novaflare'+(kit.assumed?' (padrão adotado)':''):'Padrão';
    info(stamp+' • E'+e+' • '+a+' • índice de uma ação, sem rotação ou técnicas de entrada','covered');
    switch(id) {
      case ID.mydei: {
        const [min,cap,ratio]=trace(1404103);
        own('critRate',steps(Math.min(s.build.hp,min+cap),min,100)*pct(ratio),'PV pré-combate');
        if(q.vengeance) {
          own('defZero',1,'Vingança');
          if(e>=2) own('defIgnore',15,'E2 • Vingança');
          if(e>=4) own('critDmg',30,'E4 • Vingança');
          conversions.push(()=>own('hpFlat',s.preConv.hp*skill(140404)[4],'Vingança • PV da fotografia'));
        }
        if(q.deicide) {
          s.attack.coefficient=skill(140411)[0]+(e>=1 ? .3 : 0);
          s.action={id:'140411',label:'Deicida da Ode • alvo principal',scope:'primary',coefficients:[s.attack.coefficient]};
        }
        if(e>=1) info('E1 • +30 p.p. no coeficiente de Deicida, somente nesse golpe');
        break;
      }
      case ID.phainon: {
        const [atk,limit]=trace(1408103);
        own('atkPct',pct(atk)*Math.min(limit,1+q.returns),'Entrada e retornos');
        if(q.targeted) own('critDmg',pct(skill(140804)[0]),'Alvo de aliado');
        if(q.protected) own('dmgBonus',pct(trace(1408102)[0]),'Cura ou escudo');
        if(q.transformed) {
          own('atkPct',pct(skill(140805)[3]),'Khaslana');
          own('hpPct',pct(skill(140805)[4]),'Khaslana');
          if(e>=1) own('critDmg',50,'E1 • após Suprema');
          if(e>=2) own('resPen',20,'E2 • Físico');
          info('Rodadas extras, herança de VEL e Flagelo fora do índice');
        }
        break;
      }
      case ID.castorice: {
        if(q.halfHp) own('spdPct',pct(trace(1407102)[1]),'PV ≥ 50%');
        const bonus=pct(skill(140704)[1])*q.losses;
        own('dmgBonus',bonus,'Perdas de PV');
        if(q.memoActive) {
          memo(s,'dmgBonus',bonus);
          team('resShred',pct(skill(140703)[3]),'Reino Perdido');
          team('dmgBonus',pct(skill(1140705)[0]),'Dragão recém-invocado');
        }
        if(q.dragonStrike) {
          info('Perícia substituída pelo ataque conjunto • PV de Castorice nas duas parcelas','covered');
          const [,hero,dragon]=skill(140709);
          if(!(hero>0 && dragon>0)) throw new Error('Coeficientes de Garraespectral indisponíveis');
          s.action={id:'140709',label:'Garraespectral • Castorice + Dragão por alvo',scope:'joint',coefficients:[hero,dragon]};
        }
        if(e>=1 && q.dragonStrike) s.attack.independent=q.foeHp<=50?1.4:q.foeHp<=80?1.2:1;
        if(e>=2) info('E2 • avanço, Brotar e custo do Dragão fora do índice');
        break;
      }
      case ID.cyrene: {
        team('dmgBonus',pct(skill(141504)[1]),'Talento');
        team('trueDmg',pct(skill(141502)[0])+(e>=2?Math.min(24,6*new Set(recipients.map(t=>t.char.id)).size):0),'Campo • '+recipients.length+' destinatários');
        if(q.memoActive) {
          own('critRate',pct(skill(141503)[2]),'Demiurgo');
          own('hpPct',pct(skill(1141503)[0]),'Demiurgo');
          memo(s,'critRate',pct(skill(141503)[2]));
          memo(s,'hpPct',pct(skill(1141503)[0]));
        }
        if(e) info('Ode ao Ego, Lembrança e ricochetes fora do índice');
        const [limit,per,cap,dmg]=trace(1415103);
        deferred.push(()=>{
          if(s.combat.spd>=limit) {
            team('dmgBonus',pct(dmg),'VEL ≥ '+limit);
            own('resPen',pct(per)*Math.min(cap,steps(s.combat.spd,limit,1)),'PEN de Gelo');
          }
        });
        for(const t of recipients) {
          const n=ODE[t.char.id]??1141502, p=skill(n), ode=kit.bySkill[n];
          const why=ode.name+' ['+n+'] Nv. '+ode.level;
          let effect='Sem bônus na ficha geral';
          if(!q.memoActive) { outside(why+' • confirme Demiurgo em campo'); continue; }
          switch(n) {
            case 1141502:
              if(t.rule?.group==='chrysos') { outside('Ode sem vínculo'); break; }
              give(t,'dmgBonus',pct(p[1]),why);
              if(t.slot.memoActive) memo(t,'dmgBonus',pct(p[1]));
              effect='+'+pct(p[1])+'% de Dano'; break;
            case 1141513:
              if(!t.slot.demiHp) {outside(why+' • informe a ficha do Demiurgo antes de repasses');break;}
              conversions.push(()=>{
                const atk=t.slot.demiHp*p[0],cr=t.slot.demiCrit*p[1];
                give(t,'atkFlat',atk,why); give(t,'critRate',cr,why);
                memo(t,'atkFlat',atk); memo(t,'critRate',cr);
              });
              effect='ATQ e CRIT para a Desbravadora e Mem';
              break;
            case 1141514:
              if(t.slot.stance) {
                if(t.slot.threads!==row(t,1140203)[2]) {outside(why+' • confirme acúmulos máximos');break;}
                for(const [k,v] of [['dmgBonus',p[1]],['defIgnore',p[2]]]) {
                  give(t,k,pct(v),why); memo(t,k,pct(v));
                }
                effect='Postura Suprema • Dano e Ignorar DEF';
              }
              break;
            case 1141516:
              if(t.slot.deicide && t.slot.vengeance && t.slot.attackType==='skill') {
                hit(s,t,'critDmg',pct(p[0]),why);
                effect='+'+pct(p[0])+'% Dano CRIT em Deicida';
              }
              break;
            case 1141515: give(t,'defIgnore',pct(p[1]),why); effect='Ignorar DEF +'+pct(p[1])+'%'; break;
            case 1141517:
              info(why+' • transbordamento em Asas Sobre as Ruínas fora do golpe do personagem');
              break;
            case 1141518:
              if(t.slot.knowledge) for(const mage of active.filter(x=>x.char.path==='Mage')) {
                give(mage,'atkPct',pct(p[2]),why);
                if(mage.slot.attackType==='skill') hit(s,mage,'dmgBonus',pct(p[1]),why);
              }
              effect='Conhecimento Verdadeiro • Erudição, sem instâncias extras';
              break;
            case 1141520:
              give(t,'dmgBonus',pct(p[0]),why);
              team('defShred',pct(t.slot.patron?p[1]:p[2]),why);
              effect=t.slot.patron?'Patrono':'Outro alvo';
              break;
            case 1141521:
              if(t.slot.transformed) {
                if(t.slot.ignition) give(t,'critRate',pct(p[0]),why);
                give(t,'critDmg',pct(Math.min(p[6],Math.max(0,t.slot.flames-p[4])*p[5])),why);
                effect='Ignição e Chamas • golpes adicionais fora do índice';
              }
              break;
            case 1141522:
              give(t,'dmgBonus',pct(p[0]),why);
              effect='Dano direto • detonações fora do índice';
              break;
            case 1141524:
              conversions.push(()=>{
                for(const ally of active.filter(x=>x.slot.memoActive)) memo(ally,'critDmg',t.preConv.critDmg*p[2]);
              });
              effect='CRIT dos Memoespíritos • dano exclusivo de Nox fora da ficha';
              break;
            case 1141525:
              give(target,'dmgBonus',pct(p[0]),why);
              effect='Companheiro de Vínculo • dano adicional do Escudo fora do índice';
              break;
            case 1141523: give(target,'critDmg',pct(p[0]),why); effect='Dano CRIT do Mérito Militar'; break;
            case 1141519: case 1141526: info(why+' • contagem e golpes extras fora da ficha'); break;
            default: outside(why+' • efeito especial sem cenário auditado');
          }
          odes.push({char:t.char,title:why,effect});
        }
        break;
      }
      case ID.tribbie:
        team('resPen',pct(skill(140302)[0]),'Numinosidade');
        team('vuln',pct(skill(140303)[1]),'Campo');
        own('dmgBonus',q.extras*pct(trace(1403101)[0]),'Ataques Extras');
        if(e>=1 && q.primaryHit) team('trueDmg',24,'E1 • ataque a um alvo atingido pelo Campo');
        if(e>=2) info('E2 • instâncias adicionais do Campo fora da ficha');
        if(e>=4) team('defIgnore',18,'E4 • Numinosidade');
        conversions.push(()=>own('hpFlat',active.reduce((sum,t)=>sum+t.preConv.hp,0)*trace(1403102)[0],'Campo • soma dos PV'));
        break;
      case ID.hyacine: {
        own('effRes',pct(trace(1409102)[0]),'Rastro');
        own('critRate',pct(trace(1409101)[0]),'Sorriso Sombrio');
        memo(s,'critRate',pct(trace(1409101)[0]));
        memo(s,'dmgBonus',pct(skill(140904)[2])*q.heals);
        if(q.afterRain) {
          team('hpPct',pct(skill(140903)[2])+(e>=1?50:0),'Depois da Chuva');
          team('hpFlat',skill(140903)[3],'Depois da Chuva');
        }
        if(e>=2 && q.loss) own('spdPct',30,'E2 • perda de PV');
        deferred.push(()=>{
          const [min,hp,step,heal,cap]=trace(1409103);
          if(s.combat.spd>min) {
            const extra=pct(heal)*steps(Math.min(s.combat.spd,min+cap),min,step);
            own('hpPct',pct(hp),'VEL > '+min);
            own('healing',extra,'VEL excedente');
            memo(s,'hpPct',pct(hp)); memo(s,'healing',extra);
          }
        });
        break;
      }
      case ID.cerydra: {
        own('critRate',pct(trace(1412102)[0]),'Rastro');
        const speed=trace(1412103)[1];
        own('spdFlat',speed,'Mérito Militar');
        if(target!==s) give(target,'spdFlat',speed,'Mérito Militar');
        if(q.peerage) {
          give(target,'resPen',pct(skill(141202)[4]),'Pariato');
          if(target.slot.attackType==='skill') {
            hit(s,target,'critDmg',pct(skill(141202)[0]),'Pariato');
            if(e>=1) hit(s,target,'defIgnore',20,'E1 • Pariato');
          }
        }
        if(e>=1) give(target,'defIgnore',16,'E1 • Mérito');
        if(e>=2) { give(target,'dmgBonus',40,'E2 • Mérito'); own('dmgBonus',160,'E2'); }
        conversions.push(()=>{
          const [min,step,bonus,cap]=trace(1412101);
          own('critDmg',pct(Math.min(cap,steps(s.preConv.atk,min,step)*bonus)),'ATQ de Cerydra');
          give(target,'atkFlat',s.preConv.atk*skill(141204)[1],'Mérito Militar');
        });
        break;
      }
      case ID.evernight: {
        const pair=(k,v)=>{own(k,v,'Noite Eterna e Nox');memo(s,k,v);};
        pair('critRate',pct(trace(1413101)[0]));
        if(q.lostHp) pair('critDmg',pct(trace(1413101)[2]+skill(141304)[1]));
        if(q.enigma) {
          team('vuln',pct(skill(141303)[3]),'Enigma Mais Sombrio');
          pair('dmgBonus',pct(skill(141303)[2]));
        }
        if(q.memoActive) pair('dmgBonus',pct(skill(1141303)[0]));
        conversions.push(()=>{
          const cd=s.preConv.critDmg*skill(141302)[0]+pct(trace(1413103)[count('Memory')-1]);
          for(const t of active.filter(t=>t.slot.memoActive)) memo(t,'critDmg',cd);
          info('Somente Memoespíritos em campo • +'+cd.toFixed(2)+'% Dano CRIT','covered');
        });
        break;
      }
      case ID.danhengpt:
        conversions.push(()=>give(target,'atkFlat',s.preConv.atk*trace(1414101)[0],'Companheiro de Vínculo'));
        info('Ações da Alma de Dragão fora do índice');
        break;
      case ID.aglaea:
        if(q.stance) {
          if(!q.seamSpeed || !q.memoActive) outside('Postura exige VEL da Confeccionadora em campo');
          else {
            own('spdPct',pct(skill(140203)[0])*q.threads,'Postura Suprema');
            conversions.push(()=>{
              const [k1,k2]=trace(1402101),value=k1*s.preConv.spd+k2*q.seamSpeed;
              own('atkFlat',value,'VEL das duas unidades');
              memo(s,'atkFlat',value);
            });
          }
        } else info('Sem Postura Suprema');
        break;
      case ID.anaxa:
        if(count('Mage')===1) own('critDmg',pct(trace(1405102)[0]),'Uma Erudição');
        else team('dmgBonus',pct(trace(1405102)[1]),'Múltiplas Erudições');
        own('defIgnore',q.weaknesses*pct(trace(1405103)[0]),'Fraquezas no alvo');
        if(q.weaknesses>=skill(140504)[2]) own('dmgBonus',pct(skill(140504)[0]),'Revelação da Essência');
        if(a==='skill') hit(s,s,'dmgBonus',q.foes*pct(skill(140502)[2]),'Inimigos em campo');
        break;
      case ID.cipher:
        own('atkPct',pct(skill(140602)[4]),'Perícia');
        team('vuln',pct(trace(1406103)[0]),'Cipher em campo');
        deferred.push(()=>{
          const p=trace(1406101);
          own('critRate',pct(s.combat.spd>=170?p[1]:s.combat.spd>=140?p[0]:0),'VEL 140/170');
        });
        info('Contagem de Dano Verdadeiro fora do índice');
        break;
      case ID.hysilens:
        team('vuln',pct(skill(141002)[2]),'Penalidade aplicada');
        team('defShred',pct(skill(141003)[2]),'Campo');
        deferred.push(()=>{
          const [min,step,bonus,cap]=trace(1410103);
          own('dmgBonus',pct(Math.min(cap,steps(s.combat.ehr,pct(min),pct(step))*bonus)),'Acerto de Efeito');
        });
        info('Detonações de Dano Contínuo fora do índice');
        break;
      case ID.playergirl4: {
        if(!q.memoActive) {info('Mem fora de campo • sem Suporte');break;}
        const [min,step,rate,cap]=trace(8008103);
        const energy=target.char.maxSp;
        const value=pct(skill(1800707)[0]+Math.min(cap,rate*steps(energy,min,step)))+(e>=4 && !energy?6:0);
        give(target,'trueDmg',value,'Suporte da Mem • Energia máxima '+energy);
        if(e>=1) {
          give(target,'critRate',10,'E1 • Suporte da Mem');
          if(target.slot.memoActive) { memo(target,'trueDmg',value);memo(target,'critRate',10); }
        }
        if(e>=6 && a==='ult') s.attack.fixedCrit=100;
        conversions.push(()=>{
          const [ratio,flat]=skill(1800703);
          team('critDmg',s.preConv.critDmg*ratio+pct(flat),'Mem • Dano CRIT herdado');
        });
        break;
      }
      case ID.sunday: {
        if(target===s) {info('Sem aliado-alvo para Beatificado');break;}
        const summon=target.slot.hasSummon || target.slot.memoActive;
        const p=skill(131302);
        give(target,'dmgBonus',pct(p[1]+(summon?p[3]:0))+(e>=2?30:0),'Beatificado '+(summon?'com invocação':'sem invocação'));
        give(target,'critRate',pct(skill(131304)[0]),'Talento');
        if(target.slot.memoActive) {
          memo(target,'dmgBonus',pct(p[1]+p[3])+(e>=2?30:0));
          memo(target,'critRate',pct(skill(131304)[0]));
        }
        if(e>=1) {
          give(target,'defIgnore',16,'E1 • personagem');
          if(summon) memo(target,'defIgnore',40);
        }
        conversions.push(()=>{
          const ult=skill(131303);
          const cd=s.preConv.critDmg*ult[1]+pct(ult[3]);
          give(target,'critDmg',cd,'Beatificado');
          if(target.slot.memoActive) memo(target,'critDmg',cd);
        });
        break;
      }
      case ID.robin: {
        team('dmgBonus',pct(skill(130902)[0]),'Perícia');
        team('critDmg',pct(skill(130904)[0]),'Talento');
        if(e>=1) team('resPen',24,'E1 • Concerto');
        if(e>=2) team('spdPct',16,'E2 • Concerto');
        for(const t of active.filter(follow)) hit(s,t,'critDmg',pct(trace(1309102)[0]),'Concerto • Ataque Extra');
        conversions.push(()=>{
          const [ratio,,flat]=skill(130903);
          team('atkFlat',s.preConv.atk*ratio+flat,'Concerto');
        });
        break;
      }
      case ID.bronya: {
        const [atk,ratio,flat]=skill(110103);
        team('atkPct',pct(atk),'Suprema');
        team('dmgBonus',pct(trace(1101103)[0]),'Rastro');
        give(target,'dmgBonus',pct(skill(110102)[0]),'Perícia no Carry');
        if(e>=2 && q.acted) give(target,'spdPct',30,'E2 • após ação');
        if(a==='basic') s.attack.fixedCrit=100;
        conversions.push(()=>team('critDmg',s.preConv.critDmg*ratio+pct(flat),'Suprema'));
        break;
      }
      case ID.sparkle: {
        const [atk,pen]=trace(11306103);
        team('atkPct',pct(atk)+(e>=1 && q.cipher?40:0),'Rastro e Criptografia');
        if(e>=1) own('spdPct',15,'E1 • após Perícia');
        team('vuln',q.fiction*pct(skill(1130604)[1]+(q.cipher?skill(1130603)[2]:0)),'Ficção');
        if(e>=2) team('defShred',q.fiction*10,'E2 • Ficção');
        for(const t of e===6 && q.cipher?active:[target]) {
          give(t,'resPen',pct(pen),'Bônus de Perícia');
          conversions.push(()=>{
            const [k,flat]=skill(1130602);
            give(t,'critDmg',s.preConv.critDmg*(k+(e===6 ? .30 : 0))+pct(flat),'Perícia • Sparkle');
          });
        }
        info('Pontos de Perícia e avanço fora do índice');
        break;
      }
      case ID.acheron: {
        const abyss=trace(1308102);
        const allies=count('Warlock')-1+(e>=2?1:0);
        if(['basic','skill','ult'].includes(a)) s.attack.independent=allies>=2?abyss[1]:allies===1?abyss[0]:1;
        info('O Abismo • ×'+s.attack.independent+' • '+(count('Warlock')-1)+' aliados de Inexistência','covered');
        if(a==='ult' && !(q.exEidolon && q.exProc)) hit(s,s,'resShred',pct(skill(130804)[1]),'Durante a Suprema');
        own('dmgBonus',q.knots*pct(trace(1308103)[0]),'Nó Rubro');
        if(e>=1 && q.debuffed) hit(s,s,'critRate',18,'E1 • alvo com penalidade');
        break;
      }
      case ID.kafka: {
        const [min,atk]=trace(11005101);
        deferred.push(()=>{
          for(const t of active) if(t.combat.ehr>=pct(min)) give(t,'atkPct',pct(atk),'Efeito ≥ '+pct(min)+'%');
        });
        info('Detonações e Choque fora do índice de golpe direto');
        break;
      }
      case ID.blackswan:
        team('defShred',pct(skill(1130702)[3]),'Perícia aplicada');
        if(q.epiphany) team('vuln',pct(skill(1130703)[2]),'Epifania');
        deferred.push(()=>{
          const [ratio,cap]=trace(11307103);
          team('dmgBonus',Math.min(s.combat.ehr*ratio,pct(cap)),'Acerto de Efeito');
        });
        info('Arcana e seu Ignorar DEF exclusivo fora do índice direto');
        break;
      case ID.huohuo: {
        const [,min,extra]=trace(11217102);
        for(const t of active) if(t!==s) give(t,'atkPct',pct(skill(1121703)[1]+(t.char.maxSp>=min?extra:0)),'Suprema • Energia '+t.char.maxSp);
        break;
      }
      case ID.sam:
        if(q.combustion) {
          const p=skill(1131003);
          own('spdFlat',p[2],'Combustão Completa');
          own('effRes',pct(skill(1131004)[3]),'Combustão Completa');
          own('breakEffect',pct(trace(11310101)[0]),'Combustão Completa');
          own('breakVuln',pct(p[0]),'Combustão • Quebra de ataque aprimorado');
          if(a==='ult') info('Suprema indisponível em Combustão','invalid');
        }
        conversions.push(()=>{
          const [min,step,bonus]=trace(11310103);
          own('breakEffect',pct(bonus)*steps(s.preConv.atk,min,step),'ATQ excedente');
        });
        info('Eficiência e instância de Superquebra fora do índice direto');
        break;
      case ID.ruanmei: {
        team('dmgBonus',pct(skill(130302)[0]),'Tom Acima');
        team('resPen',pct(skill(130303)[0]),'Campo');
        team('breakEffect',pct(trace(1303101)[0]),'Rastro');
        for(const t of active) if(t!==s) give(t,'spdPct',pct(skill(130304)[0]),'Talento');
        if(e>=1) team('defIgnore',20,'E1 • Campo');
        if(e>=2 && enemy.broken) for(const t of active) hit(s,t,'atk',t.base.atk*.4,'E2 • alvo quebrado');
        if(e>=4 && q.recentBreak) own('breakEffect',100,'E4 • Quebra recente');
        if(e>=6) info('E6 • duração e dano adicional do Talento fora do índice');
        deferred.push(()=>{
          const [min,step,bonus,cap]=trace(1303103);
          team('dmgBonus',pct(Math.min(cap,steps(s.combat.breakEffect,pct(min),pct(step))*bonus)),'Quebra excedente');
        });
        break;
      }
      case ID.himekonova:
        if(q.signal) team('dmgBonus',pct(skill(151002)[0]),'Semáforo');
        if(!q.protocolOff || active.some(t=>t.slot.attackType==='assist')) outside('Selecione ausência de Assistência e protocolos para isolar a ficha');
        else {
          own('critDmg',pct(skill(151004)[0]),'Horizonte do Desbravestrelas');
          own('resPen',pct(skill(151004)[1]),'Horizonte do Desbravestrelas');
        }
        break;
      case ID.robinsummeretto: {
        const talent=skill(151204),birds=skill(1151203);
        own('critRate',pct(trace(1512103)[0]),'Harmonia Reconstruída');
        memo(s,'critRate',pct(trace(1512103)[0]));
        if(q.field) {
          team('defIgnore',pct(talent[7]+q.vibes*talent[8]),'Campo');
          const dmg=pct(birds[0]+q.vibes*birds[1]);
          own('dmgBonus',dmg,'Agitação');
          memo(s,'dmgBonus',dmg);
        }
        if(q.birds) team('vuln',pct(birds[1+q.birds]),'Pássaros');
        if(e>=1) outside('E1 • contagem de dano por turno não modelada');
        if(e>=2) team('resPen',s.rule.e2.resPen,'Exceção editorial [151202] • PEN de RES');
        conversions.push(()=>{
          const t=slots[q.robinTarget];
          if(q.robinTarget==null || q.robinTarget==='') outside('Acordes Dissonantes • indique quem gerou Vibrações');
          else if(q.robinTarget===-1) info('Acordes Dissonantes • sem ativação');
          else if(!t?.preConv || t===s) info('Alvo de Vibrações indisponível','invalid');
          else {
            const [atk,per,cd,increment]=trace(1512101);
            const higher=t.preConv.atk>s.preConv.atk;
            give(t,higher?'atkFlat':'critDmg',higher?(atk+q.vibes*per)*s.preConv.hp:pct(cd+q.vibes*increment),'Acordes Dissonantes');
          }
        });
        break;
      }
      case ID.mortenaxblade:
        if(q.field) {
          const ult=skill(150703),field=trace(1507103);
          team('defShred',pct(ult[6]),'Abraço');
          team('vuln',pct(ult[3]),'Abraço');
          own('critRate',pct(ult[1]),'Fúria Infinita');
          own('critDmg',pct(ult[2]),'Fúria Infinita');
          team('dmgBonus',pct(field[0]),'Campo');
          if(count('Warlock')===1) own('dmgBonus',pct(field[2]),'Inexistência única');
          else for(const t of active) if(t.slot.attackType==='ult') hit(s,t,'dmgBonus',pct(field[1]),'Campo • Suprema');
          if(e>=1) team('resShred',20,'E1 • Campo');
        } else info('Campo e Abraço inativos');
        if(e>=2) {
          if(!follow(target)) outside('E2 • selecione Ataque Extra ou Suprema do Carry');
          for(const t of active.filter(follow)) hit(s,t,'dmgBonus',75,'E2 • Ataque Extra');
          info('E2 • teto de Carga −7 e frequência fora do índice');
        }
        break;
      case ID.dahlia:
        team('defShred',pct(skill(132103)[2]),'Murchar');
        conversions.push(()=>{
          const [ratio,,flat]=trace(1321101);
          for(const t of active) if(t!==s) give(t,'breakEffect',s.preConv.breakEffect*ratio+pct(flat),'Mais um Funeral');
        });
        break;
      case ID.pela:
        own('dmgBonus',pct(trace(1106101)[0]),'Alvo Exposto');
        team('defShred',pct(skill(110603)[1]),'Exposição');
        team('ehr',pct(trace(1106102)[0]),'Rastro');
        if(q.dispel) hit(s,s,'dmgBonus',pct(trace(1106103)[0]),'Após dissipação');
        break;
      case ID.jiaoqiu: {
        const [,base,inc]=skill(121804);
        if(q.ash) team('vuln',pct(base+(q.ash-1)*inc),'Assado Acinzentado');
        for(const t of active) if(t.slot.attackType==='ult') hit(s,t,'vuln',pct(skill(121803)[2]),'Campo • Suprema');
        deferred.push(()=>{
          const [min,step,bonus,cap]=trace(1218102);
          own('atkPct',pct(Math.min(cap,steps(s.combat.ehr,pct(min),pct(step))*bonus)),'Acerto de Efeito');
        });
        break;
      }
      case ID.fugue:
        team('defShred',pct(skill(122502)[3]),'Prece Vulpe aplicada');
        give(target,'breakEffect',pct(skill(122502)[1]),'Prece Vulpe');
        own('breakEffect',pct(trace(1225102)[0]),'Rastro');
        deferred.push(()=>{
          const [base,,,min,extra]=trace(1225103);
          for(const t of active) if(t!==s) give(t,'breakEffect',q.breaks*pct(base+(s.combat.breakEffect>=pct(min)?extra:0)),'Quebras recentes');
        });
        break;
      case ID.fuxuan:
        team('critRate',pct(skill(120802)[4]),'Matriz');
        conversions.push(()=>team('hpFlat',s.preConv.hp*skill(120802)[3],'Matriz'));
        break;
      case ID.theherta:
        own('atkPct',pct(skill(140103)[3]),'Após Suprema');
        if(count('Mage')>=2) team('critDmg',pct(trace(1401102)[0]),'Duas Erudições');
        if(q.interpretation && a==='skill') hit(s,s,'dmgBonus',pct(trace(1401101)[1]),'Interpretação');
        info('Multiplicadores da Perícia e Resposta fora da ficha');
        break;
      default: outside('Executor ausente');
    }
  }
  const finishGear=applyGear();
  for(const operation of deferred) operation();
  for(const s of active) {
    s.preConv=Object.freeze({...s.combat});
  }
  for(const convert of conversions) convert();
  finishGear();
  for(const s of active) {
    if(isBreak(s)) note(s,s.char,'partial','Quebra • camadas conferidas, Tenacidade e dano final fora do índice direto');
    if(s.references.size) note(s,s.char,'covered',[...s.references].join(' • '));
    s.references=[...s.references];
    if(!Object.values(s.combat).every(Number.isFinite) || !Object.values(s.attack).every(Number.isFinite))
      throw new Error('Camada inválida '+s.char.id);
  }
}
