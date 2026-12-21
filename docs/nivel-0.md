# Nível 0 • mecânicas e procedência

## O que está validado

O app usa somente o [StarRailRes PT](https://github.com/Mar-7th/StarRailRes/tree/03907e798b46f9eb109a1f882055cdf49ce3d374/index_new/pt) no SHA fixado. A seleção jogável usa 94 IDs. O catálogo preserva também os cinco IDs alternativos do Desbravador necessários aos vínculos compartilhados. O scanner percorre os 94 selecionáveis e os dois kits de cada um dos dez personagens Novaflare. O inventário de fonte confere também os registros alternativos.

- `node scripts/scan-mechanics.mjs` conta entidades distintas por padrão. Com `--json`, cada ocorrência aponta para a entidade, a variante e o registro de origem. Uma menção pode ser ao alvo, a uma condição ou a uma negação. Ela serve para revisão humana. O teste de alcance garante ao menos uma ocorrência por entidade e por padrão e a representação de cada eixo. Não prova que todas as mecânicas de cada kit foram classificadas.
- `node scripts/export-batch.mjs --list`, `--batch 1` ou `--ids 1204 1213 1308` leem o pacote local. A saída Markdown vai para stdout. O índice usa nomes de exibição PT-BR e desempate por ID. Os dados faltantes abrem cada lote. A ficha agrupa linhas iguais de E0, E3 e E5 e separa as variantes. Habilidades sem nó mostram as curvas sem atribuir níveis.
- `node scripts/level0-tests.mjs` roda localmente. `node scripts/build-catalog.mjs --check` e `node scripts/verify-1to1.mjs` conferem os artefatos contra a fonte pinada. O CI executa o segundo comando, que inclui o scanner, os lotes, a validação do build e as regressões numéricas.
- `node scripts/edge-level0.mjs` exige Edge, a base v32 no Git e Playwright Core acessível por importação ou pelo caminho de `PLAYWRIGHT_CORE`. O perfil do teste é isolado.

## Contrato e lacunas

As chaves dos oito eixos vivem em [mechanics-schema.js](../js/mechanics-schema.js). `false` é ausência declarada. Uma chave omitida resolve para `unreviewed` e não ativa avisos. Um valor explícito deve seguir o domínio da chave. O eixo de ações referencia o contrato compartilhado e as condições resolvidas no slot. `catalog_only` também é o padrão de equipamentos sem regra. `phase3_partial` registra a cobertura prévia e `audited_full_e0_e6` fica reservado à aprovação do lote. Nenhum selo promove um cálculo em aberto.

O [inventário](../data/missing-report.json) separa `gaps` (fonte), `structural` (vínculos, propriedades ou ações sem rótulo), `local` (curadoria) e `pendingTags` (IDs agrupados por tags por conferir, com * para todas as chaves de `allTags`). `iconIndex` identifica os caminhos distintos conferidos na árvore Git completa do SHA pinado. A validação local detecta remoções e mudanças no conjunto de caminhos. A existência dos arquivos deve ser reconferida ao trocar a revisão.

O build não atualiza automaticamente `inventory` nem `mechanics` em `scripts/review-lock.json`. Ao revisar alterações, comparar os IDs, textos e parâmetros afetados, documentar as lacunas e atualizar o hash somente depois da conferência. Gerar novamente com `node scripts/build-catalog.mjs` e versionar o relatório, catálogo, manifesto e hash do service worker juntos.

## Conferência independente dos EX

`node scripts/check-ex-source.mjs` é executado pelo revisor da [Seção 0](lotes/SECAO-0-VERIFICACAO.md) e consulta somente a revisão fixa [2528556 do TurnBasedGameData](https://github.com/DimbreathBot/TurnBasedGameData/tree/252855699b4c177e7b249cfd92e57781ec455a67). Não há consulta complementar no cliente nem no build. Este repositório de dados extraídos é comunitário. Um texto encontrado nele não equivale a uma captura validada do cliente.

[AvatarExRankConfig](https://github.com/DimbreathBot/TurnBasedGameData/blob/252855699b4c177e7b249cfd92e57781ec455a67/ExcelOutput/AvatarExRankConfig.json) usa `ACCJKGEKHKP` para o titular, `PHFMCACHFIJ` para o rank EX, `PKBNJLOLPBM.ItemID` para o material, `NMAHGFAPENI` para o alias e `NNACKOBKFGE[].Value` para parâmetros. O ID de rank coincide com o de E1 em outra tabela. A associação com o [TextMapPT](https://github.com/DimbreathBot/TurnBasedGameData/blob/252855699b4c177e7b249cfd92e57781ec455a67/TextMap/TextMapPT.json) foi conferida pelo conteúdo, pelos placeholders e pelos vetores. Os hashes SHA-256 do texto ficam no script. As chaves numéricas são strings para preservar a precisão. [AvatarStatusConfig](https://github.com/DimbreathBot/TurnBasedGameData/blob/252855699b4c177e7b249cfd92e57781ec455a67/ExcelOutput/AvatarStatusConfig.json) descreve estados parciais.

| Titular | Material | Alias | Chave PT | StatusID | Vetor em ordem |
|---|---|---|---|---|---|
| [1204](https://sr.yatta.moe/api/v2/pt/avatar/1204) | 131204 | AvatarExRankDesc_120401 | 6698854740950172452 | 10012045 | 1 · 2,4 · 6 · 12 · 4 · 20 |
| [1213](https://sr.yatta.moe/api/v2/pt/avatar/1213) | 131213 | AvatarExRankDesc_121301 | 12681617656812807847 | 10012136 | 5 · 5 · 1 · 2,4 · 1 · 3 |
| [1308](https://sr.yatta.moe/api/v2/pt/avatar/1308) | 131308 | AvatarExRankDesc_130801 | 4970627269009696231 | 10013087 | 3 · 1 · 1 · 0,8 |

O registro anterior do Yatta documentou E1 a E6. Os três endpoints ficaram indisponíveis para reconferência em 21/12/2026. Uma integração futura pode consumir as associações conferidas em um artefato complementar independente, com revisão e hashes próprios. Nesta entrega, os três textos em `ex-review.js` mantêm `external_summary`. Reservar `in_game_verified` para a transcrição literal conferida no jogo com procedência registrada. A v33 também confere as sete habilidades ocultas e bloqueia referência solo para o disparo EX.
