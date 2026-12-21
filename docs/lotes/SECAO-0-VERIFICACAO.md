# 0. DADOS FALTANTES PARA CONFERÊNCIA DO USUÁRIO

**21/12/2026 · Honkai Deck 4.7 · saneamento v33**

Base [23987f7](https://github.com/xceella/honkai-deck/commit/23987f75fd7b21d0772d52924fbfdda4f66dfa92). Revisão de responsabilidade do assistente. As pendências abaixo permanecem sob acompanhamento do revisor. Nenhum personagem foi promovido.

## Resultado por origem

| Grupo | Resultado | Decisão |
|---|---|---|
| [Inventário](../../data/missing-report.json) | 32 pares campo/ID distribuídos em oito categorias. Alguns IDs aparecem em mais de uma categoria. | Cada par deve ter exatamente uma decisão em [section-zero.mjs](../../scripts/section-zero.mjs). O exportador inclui as decisões e links do lote. |
| Estrutura esperada | 110 ações de exploração sem tipo textual, 545 nomes e 570 descrições de nós de vínculo, 1.090 descrições de nós de propriedade | Preservar. Um campo estrutural vazio não significa habilidade perdida. |
| Curadoria | 28 personagens sem assinatura atribuída, incluindo cinco caminhos da Desbravadora. Três EX sem imagem do cliente. | Sem associação inferida. Manter as três sínteses como `external_summary`. |
| Classificação | 3.941 pares de tags pendentes em personagens, 7.684 em cones e 2.848 em conjuntos | Restam 14.473 classificações. Na matriz de referência de 94 personagens de E0 a E6, 96 cenários têm cálculo coberto e 562 continuam parciais. Um cenário coberto não equivale à auditoria completa de uma unidade. |

Foram confrontados o [catálogo PT](https://github.com/Mar-7th/StarRailRes/tree/03907e798b46f9eb109a1f882055cdf49ce3d374/index_new/pt), as [habilidades EN](https://github.com/Mar-7th/StarRailRes/blob/03907e798b46f9eb109a1f882055cdf49ce3d374/index_new/en/character_skills.json), dados extraídos de outra base e fichas externas. O campo ausente permanece ausente no catálogo. Uma anotação externa não cria uma linha de nível nem autoriza o motor a usar uma fórmula desconhecida.

## Eidolons EX

As [notas 4.7](https://www.hoyolab.com/article/47394097?reply=1) identificam os titulares. Conferi os materiais, aliases, vetores, textos PT, parâmetros e status da extração [2528556](https://github.com/DimbreathBot/TurnBasedGameData/tree/252855699b4c177e7b249cfd92e57781ec455a67) com as fichas abaixo. O vínculo texto ↔ alias foi conferido por conteúdo e parâmetros. Os hashes e as chaves estão no [verificador independente](../../scripts/check-ex-source.mjs). Não houve captura direta do cliente. EX é separado de E0–E6.

| Personagem e material | Chave PT e vetor na ordem original | Resultado conferido |
|---|---|---|
| [Jing Yuan](https://www.prydwen.gg/star-rail/characters/jing-yuan) 1204 / 131204 | [6698854740950172452](https://github.com/DimbreathBot/TurnBasedGameData/blob/252855699b4c177e7b249cfd92e57781ec455a67/TextMap/TextMapPT.json#L481420) · 1 / 2,4 / 6 / 12 / 4 / 20 | +20 no teto de golpes do Senhor dos Raios, ação imediata ao alcançar o teto. No início e após cada ação dele, +240% de Dano a Jing Yuan e +6/+12 golpes por Perícia/Suprema durante quatro turnos. |
| [Dan Heng IL](https://www.prydwen.gg/star-rail/characters/imbibitor-lunae) 1213 / 131213 | [12681617656812807847](https://github.com/DimbreathBot/TurnBasedGameData/blob/252855699b4c177e7b249cfd92e57781ec455a67/TextMap/TextMapPT.json#L490611) · 5 / 5 / 1 / 2,4 / 1 / 3 | +1 no limite de Squama Sacrosancta. A cada 5 Pontos de Perícia consumidos pelos aliados, +240% de Dano por três turnos. Um Ataque Extra com **seis acertos em área e 500% do ATQ no total por alvo**, tratado como Dano de ATQ Básico, recupera 1 Squama. Os seis acertos estão no texto literal. |
| [Acheron](https://www.prydwen.gg/star-rail/characters/acheron) 1308 / 131308 | [4970627269009696231](https://github.com/DimbreathBot/TurnBasedGameData/blob/252855699b4c177e7b249cfd92e57781ec455a67/TextMap/TextMapPT.json#L490617) · 3 / 1 / 1 / 0,8 | Aliado ataca alvo com Nó Rubro. Ataque Extra de 300% do ATQ em área, seguido de 6 acertos de 80% em alvos aleatórios. +1 Sonho Retalhado e 1 Nó Rubro no inimigo com mais acúmulos. Conta como Dano de Suprema com O Abismo. Um disparo por rodada com reinício no começo da rodada dela. |

O índice de Acheron considera a parcela em área. A distribuição dos ricochetes continua fora do índice. A comparação solo fica indisponível quando o disparo exige outro integrante. A confirmação do texto de Jing Yuan e Dan Heng IL não implementa suas rotações nem promove seus lotes.

[Configuração EX](https://github.com/DimbreathBot/TurnBasedGameData/blob/252855699b4c177e7b249cfd92e57781ec455a67/ExcelOutput/AvatarExRankConfig.json) · [Status](https://github.com/DimbreathBot/TurnBasedGameData/blob/252855699b4c177e7b249cfd92e57781ec455a67/ExcelOutput/AvatarStatusConfig.json) · [Texto PT](https://github.com/DimbreathBot/TurnBasedGameData/blob/252855699b4c177e7b249cfd92e57781ec455a67/TextMap/TextMapPT.json). Os arquivos grandes podem exigir acesso pelo conteúdo bruto.

## Habilidades ocultas e campos ausentes

As sete descrições também estão ausentes em inglês. A [configuração principal](https://github.com/DimbreathBot/TurnBasedGameData/blob/252855699b4c177e7b249cfd92e57781ec455a67/ExcelOutput/AvatarSkillConfig.json) e a [tabela de colaboração](https://github.com/DimbreathBot/TurnBasedGameData/blob/252855699b4c177e7b249cfd92e57781ec455a67/ExcelOutput/AvatarSkillConfigLD.json) indicam `HideInUI=true` e ausência de `SkillDesc` nas 95 linhas examinadas. Isso explica a ausência de texto visível. Não prova que a ação interna não tenha efeitos.

| IDs | Personagem | Verificação |
|---|---|---|
| 131714, 131715, 131716, 131717 | [Rappa](https://www.prydwen.gg/star-rail/characters/rappa) | Skill31–34, 15 níveis cada. Faltam também os nomes. |
| 150110 | [Sparxie](https://www.prydwen.gg/star-rail/characters/sparxie) | Skill12, 10 níveis, sem nó. |
| 150709 | [Mortenax Blade](https://www.prydwen.gg/star-rail/characters/blade-mortenax) | Skill21, 15 níveis. |
| 150909 | [Gilgamesh](https://www.prydwen.gg/star-rail/characters/gilgamesh) | Skill21 na tabela LD, 10 níveis, sem nó. |

**[Castorice](https://www.prydwen.gg/star-rail/characters/castorice) 1407** usa contador próprio. A fonte mantém `max_sp` nulo. Em 1140710 e 1140711 falta a quinta coluna. No Sopro, se o Dragão está com até 25% dos PV máximos, seus PV caem para 1 e o efeito do Talento é disparado. O limiar fica identificado como informação externa.

## Onze habilidades sem nó

Duas são as entradas internas 150110 e 150909 acima. As nove demais têm duas linhas de Ascensão. A tabela compara parâmetros do catálogo. Só o E2 de Aha contém aqui uma referência textual explícita à segunda linha de 151129. A leitura das outras linhas não libera seleção automática por sufixo, nem pressupõe que a condição de Ascensão esteja ativa.

| ID | Linha 1 | Linha 2 |
|---|---|---|
| [151129 Aha](https://www.prydwen.gg/star-rail/characters/aha) | 10% de recuperação de Êxtase, 12% de Chance CRIT, 30% de DEF ignorada | E2 151102 referencia 10%, 20% e 60%. Resolver na exibição e preservar o original. |
| [151329 Aventurine Veraneio](https://www.prydwen.gg/star-rail/characters/aventurine-waveflair) | 15% de VEL, 1 Fervor e 1 Êxtase | 25% de VEL, 2 Fervor e 2 Êxtase. Com Ascensão ativa e Aha como único outro aliado da Euforia, conservar ambos os ramos de 1513102. |
| [150129 Sparxie](https://www.prydwen.gg/star-rail/characters/sparxie) | +50% do multiplicador, 15% de DEF ignorada, teto de 8 | +120%, 20% e teto de 12 |
| [150229 Yao Guang](https://www.prydwen.gg/star-rail/characters/yao-guang) | +20%, 12 de Energia fixa, 10 de Êxtase | +40%, 30 e 10 |
| [150329 Pearl](https://www.prydwen.gg/star-rail/characters/pearl) | Teto 75, retenções 10% e 10% | Teto 75, retenções 20% e 20% |
| [150529 Evanescia](https://www.prydwen.gg/star-rail/characters/evanescia) | Reserva 60, 10% de DEF ignorada, +75% por 480 pontos | Reserva 240, 24%, +150% por 480 pontos |
| [150629 Loba Prateada Nv. 999](https://www.prydwen.gg/star-rail/characters/silver-wolf-lv-999) | Excedente 360, conversão 20%, Dano CRIT 40% | Excedente 999, conversão 40%, Dano CRIT 40% |
| [800929 e 801029 Desbravador/a](https://www.prydwen.gg/star-rail/characters/trailblazer-elation) | +20% Dano CRIT, +200% do multiplicador, 20% Dano Verdadeiro | +30%, +300%, 20% |

## Omissões editoriais e divergências que a busca de campos vazios não detecta

| Item | Evidência e decisão |
|---|---|
| [Archer 101502](https://www.prydwen.gg/star-rail/characters/archer) e [Arlan 100802](https://www.prydwen.gg/star-rail/characters/arlan) | Custo por Perícia de 2 e 0 Pontos de Perícia respectivamente. Em Arlan há custo de PV. Requisitos para os lotes, sem simular a rotação. |
| [A Herta 140103](https://www.prydwen.gg/star-rail/characters/the-herta) | +80%/+88% de ATQ pessoal e Dano de Gelo pessoal não concedem bônus aos aliados. O Dano CRIT de equipe exige duas unidades da Erudição. VEL no E4 somente para Erudição. |
| [Anaxa 140504](https://www.prydwen.gg/star-rail/characters/anaxa) | O bônus de Dano do Talento começa na quinta Fraqueza. No nível 10, +30%. Na ficha de teste com um inimigo e cinco Fraquezas, 2.475 → 3.094. A Perícia adicional não foi somada como se fosse o mesmo golpe. |
| [Ashveil 1504](https://www.prydwen.gg/star-rail/characters/ashveil) | No nível 80, PV, ATQ, DEF e VEL são 853,776 / 776,16 / 388,08 / 106 na projeção e 852 / 771 / 382 / 106 no cartão. Manter a projeção e conferir em ficha sem equipamentos. O [guia da comunidade](https://www.hoyolab.com/article/44343577/) abriu com a barra final. Não resolve a divergência de atributos. |
| Aventurine 130406 | [Prydwen](https://www.prydwen.gg/star-rail/characters/aventurine) usa “ally” e [Icy Veins](https://www.icy-veins.com/honkai-star-rail/aventurine-profile) usa “teammate”. +50% por aliado com Escudo até +150%. Falta isolar o próprio Escudo em E6, sem outro aliado, e repetir com um aliado e com Memoespírito. Não fixar 0% em solo. |
| Veraneio 1513103 | [Prydwen](https://www.prydwen.gg/star-rail/characters/aventurine-waveflair) e [Icy Veins](https://www.icy-veins.com/honkai-star-rail/aventurine-waveflair-profile) especificam 48% pessoal, 48% para a equipe por três rodadas após ação elegível, 2 de Fervor e limite de seis ativações até nova Perícia. Não acumular 6 × 48%. Verificar se a sétima ação renova a duração, medindo Fervor separadamente. |
| Veraneio 151321 e Euforia | Espaçamento no texto PT preservado. Fórmula de dano e passivas globais sem validação completa permanecem parciais. |

Os três endereços do Yatta vinculados no [Nível 0](../nivel-0.md) não responderam nesta revisão. Nenhuma confirmação de EX depende deles.

## Verificação repetível

Na raiz, executar os comandos abaixo com Node 24. A primeira etapa consulta a extração fixada. As variáveis opcionais `TURN_BASED_DATA_DIR` e `SR_FIXTURE_DIR` apontam, respectivamente, para uma cópia da árvore complementar e para os JSONs PT da revisão fixada. O aplicativo não baixa essas bases durante o uso.

```sh
node scripts/check-ex-source.mjs
node scripts/build-catalog.mjs --check
node scripts/verify-1to1.mjs
node scripts/level0-tests.mjs
```

O teste automatizado verifica integridade, cobertura de IDs, regras e regressões. A conferência do conteúdo das páginas externas é responsabilidade do revisor a cada lote. Para mudar a classificação, documentar a justificativa por ID antes de atualizar a assinatura de revisão. Para promover um EX a `in_game_verified`, preservar prova do cliente e atualizar a verificação de procedência.

## Registro de links externos de consulta

Disponibilidade das páginas em 21/12/2026. Uma página acessível por si só não comprova o cálculo.

| Página | Origem | Consulta |
|---|---|---|
| [ashveil-build-guide](https://mobalytics.gg/honkai-star-rail/characters/ashveil-build-guide) | Já citado | Conteúdo acessível |
| [aventurine-waveflair](https://www.gacha.gg/honkai-star-rail/characters/aventurine-waveflair) | Já citado | Conteúdo acessível |
| [44343577](https://www.hoyolab.com/article/44343577/) | Já citado | Recuperado com barra final |
| [aventurine-waveflair-profile](https://www.icy-veins.com/honkai-star-rail/aventurine-waveflair-profile) | Já citado | Conteúdo acessível |
| [aglaea](https://www.prydwen.gg/star-rail/characters/aglaea) | Já citado | Conteúdo acessível |
| [aha](https://www.prydwen.gg/star-rail/characters/aha) | Já citado | Conteúdo acessível |
| [anaxa](https://www.prydwen.gg/star-rail/characters/anaxa) | Já citado | Conteúdo acessível |
| [archer](https://www.prydwen.gg/star-rail/characters/archer) | Já citado | Conteúdo acessível |
| [argenti](https://www.prydwen.gg/star-rail/characters/argenti) | Já citado | Conteúdo acessível |
| [arlan](https://www.prydwen.gg/star-rail/characters/arlan) | Já citado | Conteúdo acessível |
| [ashveil](https://www.prydwen.gg/star-rail/characters/ashveil) | Já citado | Conteúdo acessível |
| [asta](https://www.prydwen.gg/star-rail/characters/asta) | Já citado | Conteúdo acessível |
| [aventurine](https://www.prydwen.gg/star-rail/characters/aventurine) | Já citado | Conteúdo acessível |
| [aventurine-waveflair](https://www.prydwen.gg/star-rail/characters/aventurine-waveflair) | Já citado | Conteúdo acessível |
| [march-7th](https://www.prydwen.gg/star-rail/characters/march-7th) | Complementar | Conteúdo acessível |
| [march-7th-swordmaster](https://www.prydwen.gg/star-rail/characters/march-7th-swordmaster) | Complementar | Conteúdo acessível |
| [the-herta](https://www.prydwen.gg/star-rail/characters/the-herta) | Complementar | Conteúdo acessível |
| [the-dahlia](https://www.prydwen.gg/star-rail/characters/the-dahlia) | Complementar | Conteúdo acessível |
| [acheron](https://www.prydwen.gg/star-rail/characters/acheron) | Complementar | Conteúdo acessível |
| [sparxie](https://www.prydwen.gg/star-rail/characters/sparxie) | Complementar | Conteúdo acessível |
| [yao-guang](https://www.prydwen.gg/star-rail/characters/yao-guang) | Complementar | Conteúdo acessível |
| [pearl](https://www.prydwen.gg/star-rail/characters/pearl) | Complementar | Conteúdo acessível |
| [evanescia](https://www.prydwen.gg/star-rail/characters/evanescia) | Complementar | Conteúdo acessível |
| [silver-wolf-lv-999](https://www.prydwen.gg/star-rail/characters/silver-wolf-lv-999) | Complementar | Conteúdo acessível |
| [trailblazer-elation](https://www.prydwen.gg/star-rail/characters/trailblazer-elation) | Complementar | Conteúdo acessível |
| [gilgamesh](https://www.prydwen.gg/star-rail/characters/gilgamesh) | Complementar | Conteúdo acessível |
| [blade-mortenax](https://www.prydwen.gg/star-rail/characters/blade-mortenax) | Complementar | Conteúdo acessível |
| [rappa](https://www.prydwen.gg/star-rail/characters/rappa) | Complementar | Conteúdo acessível |
| [jing-yuan](https://www.prydwen.gg/star-rail/characters/jing-yuan) | Complementar | Conteúdo acessível |
| [imbibitor-lunae](https://www.prydwen.gg/star-rail/characters/imbibitor-lunae) | Complementar | Conteúdo acessível |
| [castorice](https://www.prydwen.gg/star-rail/characters/castorice) | Complementar | Conteúdo acessível |
| [47394097?reply=1](https://www.hoyolab.com/article/47394097?reply=1) | Complementar | Conteúdo acessível |
| [aventurine-profile](https://www.icy-veins.com/honkai-star-rail/aventurine-profile) | Complementar | Conteúdo acessível |
