import { mechanicsOf } from './mechanics-schema.js?v=33';
import { ID } from './engine-contract.js?v=33';

export const GROUPS = {
  synergy:'Sinergia ativa ou inativa',
  dynamic:'Dinâmicas fora do índice',
  conflict:'Sem sinergia ou conflito'
};
const n = value=>value.toLocaleString('pt-BR',{maximumFractionDigits:4});
const name = s=>s.char.displayName;
const list = slots=>slots.map(name).join(', ');

const grantsSp=(s,g)=>g.tags.spGenerator===true &&
  (g.rule.mechanic!=='mirror' || s.combat.breakEffect>=g.p.spThreshold*100);

// Somente leitura, depois do cálculo. Não confundir 'unreviewed' com um sinal positivo.
export function synergyRules(slots,carry) {
  const notes=[];
  const emit=(level,code,source,target,title,text,details={})=>notes.push({
    level,code,sourceId:source.id,targetId:target?.char.id??null,title,text,...details
  });
  const actors=slots.map(s=>{
    const {tags,actions}=mechanicsOf(s.rule,s.actions);
    if(s.char.id===ID.mar7th2 && s.slot.eidolon<2) tags.followUp=false;
    if(s.char.id===ID.mar7th && s.slot.eidolon<6) tags.providesSecondaryHeal=false;
    const gear=s.equipment.filter(g=>g.ready && !g.staticOnly && g.config.state!=='off')
      .map(g=>({...g,tags:mechanicsOf(g.rule).tags}));
    return {...s,tags,actions:s.actions??actions,gear};
  });
  const lead=actors.find(t=>t.index===carry?.index);
  const withTag=key=>actors.filter(t=>t.tags[key]===true);
  const has=id=>actors.some(t=>t.char.id===id);
  const slow=actors.filter(t=>t.tags.prefersSlowBuild===true || t.gear.some(g=>g.tags.prefersSlowBuild===true));
  const zero=actors.filter(t=>t.tags.energyModel==='zero_counter');
  const lossTargets=withTag('wantsHpLoss');

  for(const s of actors) {
    const {char,slot:q}=s;
    const tags={...s.tags};
    // Uma capacidade não determina o alvo nem a disponibilidade nesta ficha.
    if([ID.mar7th2,ID.theherta,ID.aglaea].includes(char.id)) tags.actionAdvance100=false;
    if(char.id===ID.theherta && q.eidolon<4) tags.teamSpdAura=false;
    const fireOnly=char.id===ID.dahlia;
    const single=lead && lead!==s ? lead : null;
    const title=name(s);
    const dynamic=(code,text,target=null)=>emit('dynamic',code,char,target,title,text);
    const conflict=(code,t,text)=>emit('conflict',code,char,t,title+' × '+name(t),text);

    if(tags.providesShield===true) for(const t of lossTargets) if(t!==s)
      conflict('shield_hp',t,'O escudo absorve dano inimigo e pode reduzir a perda de PV que gera Carga ou acúmulos. O consumo de PV do kit continua possível.');
    if(tags.grantsSummonToAlly===true && single?.actions?.summonSource && single.slot.hasSummon)
      emit('synergy','summon_grant',char,single,title+' → '+name(single),
        single.actions.summonSource+' concede uma invocação ao aliado em foco.',{active:true});
    if(tags.buffsSummon===true && char.id===ID.sunday) {
      const active=!!(single?.slot.hasSummon || single?.slot.memoActive);
      const reason=!single?'Escolha outro aliado como alvo.':active?
        (single.slot.hasSummon?single.actions.summonSource:'Memoespírito em campo')+' ativa o bônus adicional.':
        name(single)+' está sem invocação e sem Memoespírito ativo. Só entra o bônus comum.';
      const e1=q.eidolon>=1 && single?' E1 aplica 16% de Ignorar DEF ao personagem. A parcela de 40% da invocação está '+(active?'ativa.':'inativa.'):'';
      emit('synergy','summon_buff',char,single,title+' • Beatificado',reason+e1,{active});
    }
    if(char.id===ID.robinsummeretto && tags.hasConditionalBranch===true) {
      const t=actors.find(x=>x.index===q.robinTarget && x!==s);
      if(t?.preConv && s.preConv) {
        const ally=t.preConv.atk,source=s.preConv.atk,higher=ally>source;
        emit('synergy','robin_branch',char,t,'Acordes Dissonantes • '+(higher?'ATQ':'Dano CRIT'),
          'Antes das conversões, '+name(t)+' tinha '+n(ally)+' de ATQ '+(higher?'>':'≤')+' '+n(source)+' de '+title+'.',
          {active:true,branch:higher?'atk':'critDmg',ally,source});
      } else emit('synergy','robin_branch',char,null,'Acordes Dissonantes','Sem aliado gerando Vibrações neste cenário.',{active:false});
    }
    if(tags.pathRequirement==='Warlock' && char.id===ID.acheron) {
      const count=actors.filter(t=>t!==s && t.char.path===tags.pathRequirement).length;
      const need=q.eidolon>=2?1:2;
      const applies=['basic','skill','ult'].includes(q.attackType);
      emit('synergy','abyss',char,s,'O Abismo • '+count+'/'+need+' de Inexistência',
        (q.eidolon>=2?'E2 reduz a exigência em um aliado. ':'')+(applies?
          'Multiplicador deste golpe ×'+n(s.attack.independent)+'.':'Escolha Básico, Perícia ou Suprema para aplicar o multiplicador.'),
        {count,need,active:applies && count>=need});
    }
    if(tags.pathRequirement==='Mage' && char.id===ID.theherta) {
      const count=actors.filter(t=>t.char.path===tags.pathRequirement).length;
      emit('synergy','erudition',char,s,'Erudição • '+count+'/2',
        count>=2?'O rastro concede Dano CRIT à equipe.':'Falta outro integrante da Erudição para o bônus de Dano CRIT.',
        {active:count>=2,count,need:2});
    }
    if(tags.grantsAllyEnergy===true) {
      const isSingle=char.id===ID.sunday;
      const targeted=char.id===ID.robinsummeretto;
      const targets=isSingle?[single].filter(Boolean):actors.filter(t=>t!==s && (!fireOnly || t.char.element==='Fire'));
      for(const t of targets) if(zero.includes(t))
        conflict('zero_energy',t,targeted?'Se for alvo da Suprema de Robin, a Energia recuperada não abastece o contador.':'Usa contador de Energia Zero. A regeneração de Energia não abastece esse recurso.');
      if(targets.some(t=>t.tags.energyModel==='standard')) dynamic('energy',fireOnly?'Recuperação condicional se o aliado de Fogo implantar Fraqueza ao atacar.':'Recupera Energia e pode antecipar a próxima Suprema.',isSingle?single:null);
    }
    if(tags.actionAdvance100===true && single) {
      const targeted=char.id===ID.robinsummeretto;
      dynamic('advance','Pode avançar a ação de '+(targeted?'um aliado designado':name(single))+' em 100%.',targeted?null:single);
    }
    if(char.id===ID.mar7th && tags.providesSecondaryHeal===true) dynamic('march_heal','E6 pode curar um aliado protegido pelo Escudo da Perícia no início do turno dele.');
    if(char.id===ID.mar7th2 && tags.followUp===true) dynamic('march_follow','E2 habilita Ataque Extra condicionado ao ataque do Mestre.');
    if(tags.teamActionAdvance===true) dynamic('advance_team','O avanço da equipe altera a ordem de ações.');
    if(tags.extraTurn===true) dynamic('turn','Turnos extras dependem da sequência de ações.');
    if(tags.spGenerator===true && s.kit.variant!=='legacy') dynamic('sp','Pode repor Pontos de Perícia durante a rotação.');
    if(tags.teamSpdAura===true) dynamic('speed',char.id===ID.theherta?
      'E4 aumenta a VEL apenas da Erudição.':'A VEL da equipe já entra na ficha. O número de ações por ciclo pode mudar.');

    for(const t of actors) if(t!==s && t.tags.primaryScaling==='hp' &&
        t.statSources.atk.some(x=>x.ownerName==='['+char.id+'] '+title))
      conflict('atk_hp',t,'A parcela de ATQ não aumenta golpes que usam apenas PV. Os demais bônus continuam válidos.');
    const tempo=(source,targets)=>{
      for(const t of targets) if(slow.includes(t))
        emit('conflict','slow_timing',source,t,source.name+' × '+name(t),
          'Confira a ordem de ações da build lenta. Avanço e VEL em combate não mudam o limiar pré-batalha da Poetisa.');
    };
    if(tags.teamSpdAura===true || tags.teamActionAdvance===true) tempo(char,actors.filter(t=>t!==s && (char.id!==ID.theherta || t.char.path==='Mage')));
    else if(tags.actionAdvance100===true && single && char.id!==ID.robinsummeretto) tempo(char,[single]);
    for(const g of s.gear) {
      if(g.tags.providesSecondaryHeal===true) {
        const when={
          fort:'Após a Suprema, cura a equipe e reforça a cura do aliado com menos PV.',
          wildfire:'No início da batalha, restaura uma parte dos PV perdidos da equipe.',
          fright:'Quando um aliado usa a Suprema, cura o aliado com menor percentual de PV.'
        };
        emit('dynamic','secondary_heal',g.item,s,g.item.name,(when[g.rule.mechanic]??'Confira a condição de cura da passiva.')+' Cura complementar.');
      }
      if(g.tags.grantsAllyEnergy===true) {
        emit('dynamic','gear_energy',g.item,s,g.item.name,'Recupera Energia para a equipe no início de cada onda.');
        for(const t of zero) emit('conflict','zero_energy',g.item,t,g.item.name+' × '+name(t),
          'O contador não recebe Energia no início da onda.');
      }
      const aura=g.rule.mechanic==='amphoreus'?s.slot.memoActive:g.config.state==='on';
      if(g.tags.teamSpdAura===true && aura) {
        const bonus=g.rule.mechanic==='melody'?g.p.speed*100:g.p.speed;
        emit('dynamic','gear_speed',g.item,s,g.item.name,'A ficha inclui +'+n(bonus)+'% de VEL para a equipe. Personagens lentos podem agir mais vezes por ciclo.');
        tempo(g.item,actors);
      }
      if(grantsSp(s,g)) emit('dynamic','gear_sp',g.item,s,g.item.name,
        g.rule.mechanic==='melody'?'Recupera um Ponto de Perícia após a Suprema.':'Pode recuperar Pontos de Perícia durante a rotação.');
    }
  }
  const territories=withTag('exclusiveTerritory');
  if(territories.length>1) emit('conflict','territory',territories[0].char,territories[1],
    'Territórios exclusivos',list(territories)+' disputam o mesmo espaço. Planeje ativações em momentos diferentes.');
  const hungry=withTag('heavySpConsumer');
  if(hungry.length>1 && !actors.some(s=>(s.tags.spGenerator===true && s.kit.variant!=='legacy') ||
      s.gear.some(g=>grantsSp(s,g))))
    emit('conflict','sp_pressure',hungry[0].char,hungry[1],'Possível gargalo de Pontos de Perícia',
      list(hungry)+' têm consumo alto e não há gerador identificado. Confira a rotação e as tags pendentes.');
  for(const s of withTag('dotDetonator')) if(withTag('dotApplier').some(t=>t!==s))
    emit('synergy','dot',s.char,null,'Detonação de DoT','A detonação depende dos efeitos contínuos ativos no alvo.');
  for(const s of withTag('enablesSuperBreak'))
    emit('dynamic','super_break',s.char,null,name(s)+' • Superquebra','Confira a Tenacidade e a janela de Superquebra do cenário.');
  for(const [a,b] of [[ID.saber,ID.gilgamesh],[ID.archer,ID.tohsakarin]]) if(has(a)&&has(b)) {
    const pair=actors.filter(t=>[a,b].includes(t.char.id));
    emit('dynamic','fate',pair[0].char,pair[1],'Fate • '+list(pair),'A sequência de ataques conjuntos ainda aguarda auditoria.');
  }
  const elation=actors.filter(t=>t.char.path==='Elation');
  if(elation.length>=2 || has(ID.nihilux)) emit('dynamic','elation',elation[0]?.char??actors[0].char,null,
    'Euforia • '+elation.length+'/4','A geração de pontos de Piada e o Instante Aha dependem da rotação.');
  return notes;
}
