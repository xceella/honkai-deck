// Cada achado tem escopo, decisão e uma fonte que o revisor deve reabrir.
import assert from 'node:assert/strict';
import { EX_REVIEW } from '../js/ex-review.js';
import { EX_MATERIAL } from '../js/engine-contract.js';

const data='https://github.com/DimbreathBot/TurnBasedGameData/blob/'+EX_REVIEW.extraction+'/';
const guide=slug=>'https://www.prydwen.gg/star-rail/characters/'+slug;
const source=(field,ids,result,url)=>({field,ids:ids.split(' '),result,url});
const hidden='Oculta no cliente segundo HideInUI. Preservar o vazio e não duplicar uma ação visível.';
const level='Ascensão da Euforia. Duas linhas disponíveis. Não aplicar uma linha pelo sufixo do ID nem fora do estado ativo.';
export const findings=[
  source('characters.max_sp','1407','Contador próprio. Não converter em Energia convencional.',guide('castorice')),
  source('character_skills.params #5','1140710 1140711','Limiar externo de 25% dos PV máximos do Dragão. Preservar a coluna ausente.',guide('castorice')),
  source('character_ranks.referênciaExterna','151102','E2 referencia a linha 2 de 151129. Resolver apenas na apresentação.',guide('aha')),
  source('character_skills.name','131714 131715 131716 131717',hidden,data+'ExcelOutput/AvatarSkillConfig.json'),
  ...['character_skills.desc','character_skills.semNó'].flatMap(field=>[
    source(field,field.endsWith('desc')?'131714 131715 131716 131717 150110 150709':'150110',hidden,data+'ExcelOutput/AvatarSkillConfig.json'),
    source(field,'150909',hidden,data+'ExcelOutput/AvatarSkillConfigLD.json')
  ]),
  ...Object.entries({'150129':'sparxie','150229':'yao-guang','150329':'pearl','150529':'evanescia',
    '150629':'silver-wolf-lv-999','151129':'aha','151329':'aventurine-waveflair','800929 801029':'trailblazer-elation'})
    .map(([ids,slug])=>source('character_skills.semNó',ids,level,guide(slug))),
  ...Object.entries(EX_MATERIAL).flatMap(([id,mat])=>[
    source('items.desc',mat,'Material sem descrição. Parâmetros conferidos na tabela EX.',data+'ExcelOutput/AvatarExRankConfig.json'),
    source('character_ranks.semTabelaEX',id,'EX independente de E0–E6. Texto PT extraído, chave '+EX_REVIEW.effects[id].ptKey+'.',data+'TextMap/TextMapPT.json')
  ])
];
export function verifyFindings(report,rows=findings) {
  const pairs=Object.entries(report.gaps).flatMap(([key,ids])=>ids.map(id=>key+' '+id));
  for(const row of rows) {
    assert.equal(new URL(row.url).protocol,'https:');
    assert(row.result.trim().length);
  }
  assert.deepEqual(rows.flatMap(r=>r.ids.map(id=>r.field+' '+id)).sort(),pairs.sort(),
    'Revisar a Seção 0 por campo e ID');
  return pairs.length;
}
