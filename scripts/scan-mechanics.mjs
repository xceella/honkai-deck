import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { readCatalog, resolveKit } from '../js/catalog-resolver.js';
import { AXES, mechanicsOf } from '../js/mechanics-schema.js';
import { cleanGameMarkup } from '../js/text-format.js';
import { variants } from './missing-data.mjs';

export async function readJSON(path,hash) {
  const body=await readFile(new URL('../'+path,import.meta.url),'utf8');
  if(hash && createHash('sha256').update(body).digest('hex')!==hash)
    throw Error('Integridade local inválida em '+path);
  return JSON.parse(body);
}
export const localCatalog=()=>readCatalog(readJSON);

// Ocorrências, inclusive menções a outros personagens e condições negativas.
// A classificação humana verifica agente, alvo, ativação, negação e duração.
export const PATTERNS=[
  ['energyModel','Energia',/energia|spaddedratio|spratio|spregen/i],
  ['grantsAllyEnergy','Energia para aliado',/(?:recuper|regener|restaur).{0,65}energia.{0,75}aliad/i],
  ['scalesWithAllyMaxEnergy','Energia máxima',/energia máxima/i],
  ['summonKind','Invocação na barra',/barra de ação|(?:invoca|convoca).{0,125}\bVEL\b|senhor dos raios|dinheirinho|alma de dragão/i],
  ['summonKind','Memoespírito',/memoespírito|memosprite/i],
  ['grantsSummonToAlly','Invocação concedida',/companheiro de vínculo|concede.{0,60}invocação/i],
  ['buffsSummon','Modificador de invocação',/invocaç(?:ão|ões)/i],
  ['reducesDamageTaken','Mitigação',/dano recebido.{0,18}reduz|diminui o dano causado a todos os aliados/i],
  ['providesShield','Escudo',/escudo|shield/i],
  ['providesMainHeal','Cura',/cura|heal|(?:restaura|recupera|regenera).{0,42}PV\b/i],
  ['providesSecondaryHeal','Cura complementar',/restaura.{0,72}PV\b|cura adicional/i],
  ['selfHpDrain','Perda ou consumo de PV',/(?:perd|consom|consum|reduz).{0,36}\bPV\b|\bPV\b.{0,18}(?:perdid|consumid|reduzid)/i],
  ['teamHpDrain','Consumo de PV de aliados',/consom.{0,36}PV.{0,40}aliad/i],
  ['wantsHpLoss','Gatilho de perda de PV',/(?:quando|após|sempre que).{0,72}(?:perde|consom).{0,24}PV/i],
  ['convertsHealToCharge','Registro de cura',/cura (?:realizada|recebida)|cura.{0,90}carga|registra.{0,60}cura/i],
  ['buffsEffectHitRate','Acerto de Efeito',/acerto de efeito|StatusProbability/i],
  ['buffsDamage','Bônus de Dano',/dano causado|a mais de dano|aumenta.{0,35}dano|AllDamageTypeAddedRatio/i],
  ['primaryScaling','Escala de atributos',/ATQ|PV máximos|DEF|efeito de quebra|AttackAdded|HPAdded|DefenceAdded/i],
  ['buffsAtk','ATQ',/aumenta.{0,48}ATQ|AttackAdded/i],
  ['buffsHp','PV máximos',/aumenta.{0,48}PV máximos|HPAdded/i],
  ['buffsCrit','CRIT',/CRIT|Critical/i],
  ['hasConditionalBranch','Ramo condicional',/caso contrário|se .{1,64}(?:maior|menor|inferior|superior)/i],
  ['actionProfile','Ação',/Normal|BPSkill|Ultra|Talent|Assist|perícia|suprema/i],
  ['followUp','Ataque Extra',/ataques? extras?|followup/i],
  ['counterAttack','Contra-ataque',/contra[- ]?ataque|contra-ataca/i],
  ['breakAttack','Quebra',/quebra|breakdamage/i],
  ['elation','Euforia',/euforia|elation|instante aha|pontos? de piada/i],
  ['actionAdvance100','Avanço de ação',/avan[çc].{0,65}aç(?:ão|ões)|aç(?:ão|ões).{0,30}avan[çc]/i],
  ['teamActionAdvance','Avanço em equipe',/aç(?:ão|ões) de todos|todos os aliados.{0,50}avan[çc]/i],
  ['extraTurn','Turno Extra',/turnos? extras?|rodadas? extras?/i],
  ['selfSpeed','VEL individual',/\bVEL\b (?:base |do usuário |em |aumenta)|SpeedAddedRatio|BaseSpeed/i],
  ['teamSpdAura','VEL em equipe',/\bVEL\b.{0,35}(?:todos|aliados|equipe)|(?:todos|aliados|equipe).{0,35}\bVEL\b/i],
  ['prefersSlowBuild','Limiar de VEL baixa',/\bVEL\b.{0,42}(?:abaixo|inferior|menor)/i],
  ['wantsToBeHit','Atração de ataques',/provocaç|sofrer ataques|ser atacad|receber um ataque/i],
  ['delaysOrFreezesEnemy','Atraso ou Congelamento',/atrasa|congela|retarda/i],
  ['exclusiveTerritory','Território',/território/i],
  ['deploysZoneOrField','Campo ou Zona',/\bcampo\b|zona|matriz|barreira/i],
  ['fieldTicksOnOwnTurn','Duração de Campo',/(?:campo|zona).{0,95}(?:turno|rodada)/i],
  ['pathRequirement','Caminho',/inexistência|erudição|caminho/i],
  ['chrysosHeir','Chrysos',/chrysos/i],
  ['frequentDebuffer','Penalidades',/penalidade|debuff|reduz.{0,15}(?:DEF|RES)/i],
  ['heavySpConsumer','Pontos de Perícia',/pontos?(?:\(s\))? de perícia/i],
  ['spGenerator','Geração de Pontos de Perícia',/(?:recupera|regenera|restaura|obtém).{0,45}ponto.{0,4} de perícia/i],
  ['enablesSuperBreak','Superquebra',/super(?:[ -]?| dano de )quebra/i],
  ['dotApplier','DoT',/dano contínuo|dano periódico|\bDoT\b|sangramento|cisalhamento|choque|queimadura|lacer[aã]/i],
  ['dotDetonator','Detonação de DoT',/detona|(?:dano contínuo|DoT).{0,110}imediat|imediat.{0,110}(?:dano contínuo|DoT)/i]
];

export function scan(catalog) {
  const counts={characters:0,cones:0,sets:0};
  const patterns=[...PATTERNS,['energyModel','Sem Energia']];
  const matches=patterns.map(([tag,label])=>({axis:AXES.findIndex(keys=>keys.includes(tag))+1,
    tag,label,...counts}));
  const entities={};
  const t=catalog.raw;
  const sources={kits:0,skills:0,trees:0,ranks:0,properties:0};
  function record(kind,id,scanRows) {
    const hits=new Map();
    function hit(index,key) {
      if(!hits.has(index)) {
        matches[index][kind]++;
        hits.set(index,new Set());
      }
      hits.get(index).add(key);
    }
    function row(key,...parts) {
      const text=cleanGameMarkup(parts.flat(Infinity).join(' '),id).replace(/\s+/g,' ');
      PATTERNS.forEach(([, ,pattern],i)=>{if(pattern.test(text)) hit(i,key);});
    }
    function props(key,properties) {
      for(const prop of properties?.flat()??[]) {
        sources.properties++;
        row(key+'.'+prop.type,prop.type);
      }
    }
    scanRows(row,props);
    if(kind==='characters' && catalog.charsMap.get(id).maxSp===0) hit(matches.length-1,'maxSp • contrato COUNTERS');
    const audit=mechanicsOf(catalog.rules[kind][id]);
    entities[kind+':'+id]={auditStatus:audit.auditStatus,
      occurrences:[...hits].map(([index,set])=>({tag:matches[index].tag,label:matches[index].label,sources:[...set]}))};
    counts[kind]++;
  }
  for(const id of Object.keys(catalog.rules.characters)) record('characters',id,(row,props)=>{
    for(const v of variants(id)) {
      const kit=resolveKit(catalog,id,0,v);
      sources.kits++;
      for(const sk of kit.skills) {
        sources.skills++;
        row(v+'/skill/'+sk.id,sk.type,sk.name,sk.desc);
      }
      for(const node of Object.values(kit.byNode)) {
        sources.trees++;
        const key=v+'/tree/'+node.id;
        row(key,node.name,node.desc);
        props(key,node.properties);
      }
      for(const r of kit.ranks) {
        sources.ranks++;
        row(v+'/rank/'+r.id,r.name,r.desc);
      }
    }
  });
  for(const item of catalog.cones) record('cones',item.id,(row,props)=>{
    row('light_cones',item.desc);
    row('light_cone_ranks',item.skillName,item.skillDesc);
    props('properties',item.properties);
  });
  for(const item of Object.values(t.relic_sets)) record('sets',item.id,(row,props)=>{
    item.desc.forEach((desc,i)=>row('relic_sets/'+(i+1)*2+'p',desc));
    props('properties',item.properties);
  });
  const unmapped=Object.keys(entities).filter(k=>!entities[k].occurrences.length);
  return {revision:catalog.manifest.revision,counts,sources,matches,unmapped,entities};
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const result=scan(await localCatalog());
  if(process.argv.includes('--json')) console.log(JSON.stringify(result,null,2));
  else {
    console.log('Ocorrências candidatas por entidade • personagens / cones / conjuntos');
    console.log(result.counts,result.sources);
    console.log('Entidades sem ocorrência',result.unmapped);
    for(const m of result.matches) console.log(m.axis,m.label,[m.characters,m.cones,m.sets].join('/'));
    console.log('Use --json para consultar IDs, variantes e fontes. Ocorrência não aprova cobertura.');
  }
}
