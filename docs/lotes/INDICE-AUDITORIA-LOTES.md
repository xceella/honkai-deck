# 0. DADOS FALTANTES PARA CONFERÊNCIA DO USUÁRIO

Este documento centraliza tudo o que já foi auditado no projeto **honkai-deck** até o **Nível 0 (`eae0445`)** e acompanha o progresso definitivo do pente-fino em **19 lotes de 5 personagens (A–Z)**, além das etapas posteriores de Cones de Luz e Relíquias/Ornamentos.

> **AVISO DE REVISÃO OBRIGATÓRIA (HANDOFF):** Os Lotes 01, 02 e 03 nesta branch contêm desvios de padronização, erros cometidos durante a auditoria e pontos não validados contra o código-fonte real da branch `feat/level0-tags-synergy-foundation`. Consulte a **Seção 6 (Registro de Erros, Desvios Abertos, Consulta Externa e Checklist de Revisão Independente)** antes de aproveitar qualquer especificação ou seguir para o Lote 04. **O revisor está explicitamente autorizado e instruído a consultar links e fontes externas (Seção 6.4)** sempre que houver dados faltantes ou ambiguidades de tradução/mecânica nos lotes.

Nenhuma lacuna abaixo recebeu valor presumido para liberar cálculo. Toda nova lacuna encontrada nos lotes será registrada aqui no topo.

| Origem | Lacuna na fonte pinada (`StarRailRes` `03907e7`) | Conferência atual | Lote de fechamento |
|---|---|---|---|
| `items.json` e `character_ranks.json` | Materiais EX `131204`, `131213`, `131308` sem `desc` e sem tabela numérica EX | Vetores confirmados em `TurnBasedGameData@2528556` e textos mecânicos conferidos via Prydwen/Game8 (ver seção 0.1). Seguem como `external_summary` até eventual conferência in-game PT-BR (`in_game_verified`). | Lotes 1 (`1308` — revisar), 6 (`1213`) e 11 (`1204`) |
| `character_ranks.json` (`151102`) e `character_skills.json` (`151129`) | **Aeon ★ Aha:** `151129` sem nó em `level_up_skills` (2 linhas) + vazamento de template `#{series_ref_skill_desc:UIText_SeriesSkillDescFormat,151129,2}` no E2 + Passiva Global (Prydwen) ausente no export + fórmula de `Dano de Euforia` pendente no motor | Resolvido via Prydwen: Linha 1 = E0–E1 (`+12% CRIT`, `30% Ignorar DEF`) e Linha 2 = E2+ (`+20% CRIT`, `60% Ignorar DEF`). `Elation DMG` não usa `DMG Boost`; dano pessoal mantido `partial` (*fail-closed*) até fórmula de Euforia. | Lote 2 (`1511` — revisar) |
| `character_skills.json` (`101502`) | **Archer:** texto PT-BR de *Caladbolg II* não informa custo de **2 SP por uso** | Confirmado ao vivo no Prydwen (`2 SP/Perícia`); registrado no motor de SP e avisos sem alterar texto oficial. | Lote 2 (`1015` — revisar) |
| `character_skills.json` (`100802`) | **Arlan:** texto PT-BR de *Quebra-Grilhões* não explicita custo de **0 SP por uso** | Confirmado via Prydwen (`0 SP/Perícia`); registrado no motor de SP e avisos sem alterar texto oficial. | Lote 3 (`1008` — revisar) |
| `character_skills.json` (`151329`, `151321`) | **Aventurine - Veraneio:** `151329` sem nó em `level_up_skills` (2 linhas) + erro de espaçamento `de21%`/`de22,05%`/`de23,1%` em `151321` + fórmula de `Dano de Euforia` pendente | Resolvido e revisado: Linha 1 = Ascensão Nv. 1 (`Aha E0–E1`, `+15% VEL`), Linha 2 = Ascensão Nv. 2 (`Aha E2+`, `+25% VEL`), mantendo **ambos** os ramos de `1513102` ativos com `Aeon ★ Aha` sendo único aliado da Euforia. Dano pessoal mantido `partial` (*fail-closed*). | Lote 3 (`1513` — revisar) |
| `characters.json` (`1504`) | **Ashveil:** leve divergência de base Nv. 80 entre `StarRailRes` (`853,776/776,16/388,08`) e card do Prydwen (`852/771/382`) | Mantido `StarRailRes` `03907e7` como fonte oficial 1:1 para os atributos-base do app. | Lote 3 (`1504` — revisar) |
| `character_skills.json` (`1140710`, `1140711`) | Sopro de Chama Negra da Castorice pede `#5[i]%` com apenas 1 coluna na linha | Limiar confirmado via Prydwen/Game8: **25% dos PV máximos do Dragão** (reduz PV a 1 e dispara *Asas que Varrem as Ruínas*). | Lote 4 (`1407`) |
| `characters.json` (`1407`) | `max_sp` nulo na Castorice | Tratado estruturalmente como `energyModel: "zero_counter"` (Energia 0). | Lote 4 (`1407`) |
| `character_skills.json` | 7 habilidades sem `desc` (`131714`–`131717` também sem `name`; `150110`, `150709`, `150909`) | Conferir nos respectivos lotes (as 4 da Rappa são sub-habilidades internas). | Lotes 9 (`1509`), 13 (`1507`), 15 (`1317`) e 17 (`1501`) |
| `character_skill_trees.json` | 11 habilidades multi-linha sem nó direto em `level_up_skills` (`150110`, `150129`, `150229`, `150329`, `150529`, `150629`, `150909`, `151129`, `151329`, `800929`, `801029`) | `151129` (Lote 2) e `151329` (Lote 3) resolvidos como Ascensão da Euforia Nv. 1 (`Aha E0–E1`) vs Nv. 2 (`Aha E2+`); demais `*29` seguem o mesmo padrão e serão conferidas em cada lote. | Lotes 2–3 (revisar), 6, 7, 9, 12, 14, 17 e 19 |
| `signature_cones.json` | 28 personagens sem vínculo local de assinatura (4★ e 5 caminhos da Desbravadora) | Esperado (sem cone 5★ exclusivo); nenhum vínculo inferido. | — |

### 0.1. Conferência consolidada dos 3 Eidolons EX e Castorice (Prydwen / Game8 + `TurnBasedGameData@2528556`)

Os Eidolons EX são **habilidades/bônus extras e independentes de E0–E6** (`exEidolon: true/false`, nunca "E7").

| Titular | Nome EX (EN) | Vetor (`TurnBasedGameData@2528556`) | Resumo mecânico conferido | Observação de auditoria |
|---|---|---|---|---|
| **[1308] Acheron** (`131308`) | *A Glance Through Rime to Bone* | `3 · 1 · 1 · 0,8` | Quando aliado ataca inimigo com Nó Rubro, Acheron lança Ataque Extra (1× por turno da Acheron): 300% ATQ em área + 6 acertos aleatórios de 80% ATQ, +1 Sonho Cortado e +1 Nó Rubro no alvo com mais acúmulos. Conta como Dano de Suprema e ativa *O Abismo*. | Coberto em `action_estimate` (`300% ATQ` + *O Abismo*, excluindo 6 ricochetes), exigindo aliado. Incluído no **Lote 01** (pendente de revisão independente). |
| **[1213] Dan Heng • Embebidor Lunae** (`131213`) | *Moonset Stills the Deep* | `5 · 5 · 1 · 2,4 · 1 · 3` | Aumenta o teto de Escama Sacrossanta em +1. A cada 5 Pontos de Perícia consumidos por aliados, lança Ataque Extra que aumenta seu Dano em +240% por 3 turnos, causa 500% ATQ Imaginário em área (conta como Dano de Ataque Básico) e ganha +1 Escama Sacrossanta. | **Correção registrada:** trata-se de 1 golpe em área de `500% ATQ` contando como Ataque Básico (corrigindo o resumo anterior de "6 golpes adicionais"). Aplicar no **Lote 6**. |
| **[1204] Jing Yuan** (`131204`) | *One Quiet Cup of Thunder* | `1 · 2,4 · 6 · 12 · 4 · 20` | Teto de acertos do Senhor dos Raios +20; ao atingir o teto, age imediatamente. No início do combate e após cada 1 ação do Senhor dos Raios, aprimora-o concedendo +240% de Dano a Jing Yuan e +6/+12 acertos extras em Perícia/Suprema por 4 turnos. | Janela de `+240%` Dano entra no cenário explícito; ação imediata e acertos extras ficam em `dynamic`. Fechamento final no **Lote 11**. |
| **[1407] Castorice** (`1140710`, `1140711`) | *Sopro de Chama Negra* | Coluna `#5` = `25%` | Quando os PV atuais do Dragão estão em `<= 25%` dos PV máximos, ativar o Sopro reduz os PV dele a 1 e dispara o efeito do Talento *Asas que Varrem as Ruínas*. | Registra limiar de `25%` sem inventar coluna no JSON oficial. Fechamento final no **Lote 4**. |

---

# 1. Estado do Repositório, Branches e Arquitetura Auditada

- **Repositório:** `xceella/honkai-deck`
- **Fonte canônica pinada:** `Mar-7th/StarRailRes` (`index_new/pt/`) no commit `03907e798b46f9eb109a1f882055cdf49ce3d374`
- **Catálogo auditado em identidade 1:1:** 94 personagens selecionáveis (99 na fonte), 172 Cones de Luz, 64 conjuntos de Relíquias/Ornamentos, 66 pares de cones assinatura (0 divergências de Caminho), 10 variantes Novaflare + 60 ranks fortalecidos, 3 materiais EX, 1.982 ícones verificados e 0 vazamentos de markup em 13.360 textos.

| Etapa | Branch | SHA | PWA | O que foi auditado e validado no CI |
|---|---|---|---|---|
| Base produção | `main` | `dbbb211` | — | Preservada intacta (nenhum PR ou merge efetuado). |
| Fase 1 | `feat/phase1-integrity-containment` | `8d839fe` | v28 | Contratos 1:1, política *fail-closed*, separação `1510`/`1512`, `21023`/`21032`, `302`, `124`, contadores Energia 0, `exEidolon` independente, sanitização HTML. |
| Fase 2 | `feat/phase2-data-unification` | `7c57a10` | v29 | Correção das 4 tags/flags (`isHpScaler` 16, `isCritSupport` 4, `"Dano CRIT em Equipe"`, `critCappedNatural` Hyacine/Cerydra, remoção de `zzz`), `build-catalog.mjs`, 28 cones S1–S5, 17 conjuntos, PWA atômica. |
| Fase 3 | `feat/phase3-kits-and-trees` | `d2a1e67` | v30 | `kit-resolver.js` compartilhado Elenco ↔ Bancada (763 resoluções E0–E6), 10 Novaflare + 60 ranks fortalecidos, 33 personagens, conjuntos `119`/`311`/`328` (total 20), `review-lock.json`, 12 golden tests e 120 permutações `preConv`. |
| Fase 3.1 | `feat/phase3.1-semantic-integrity` | `aa4d64e` | v31 | Fechamento de `A01`–`A09` + gatilho EX Acheron: `action-contract.js`, Castorice 2 parcelas (`19.987 → 21.664`), separação `normalized_100` vs `action_estimate`, consistência de estados de Robin Summeretto, bloqueio de duplicatas/5º slot, `vs. solo` justo (`0%`), unicidade `level_up_skills` (2.400 níveis independentes), desacoplamento de `RANGE` e classificação `A09`. |
| Nível 0 | `feat/level0-tags-synergy-foundation` | `eae0445` | v32 | `mechanics-schema.js` (45 tags em 8 eixos), `synergy-rules.js` (3 grupos na Bancada: `synergy`, `dynamic`, `conflict`), `scan-mechanics.mjs`, `export-batch.mjs` (19 lotes), `missing-report.json` e `check-ex-source.mjs`. |
| Documentação de lotes | `docs/auditoria-lotes` | atual | — | Branch dedicada para salvar este índice e as especificações `docs/lotes/Lote-XX-especificacao.md`. |

---

# 2. Inventário Já Coberto até o Nível 0 (`phase3_partial`)

Os itens abaixo já possuem regras funcionando na Bancada (passaram nas Fases 1–3.1 e Nível 0), mas ainda aguardam o pente-fino definitivo dos 8 eixos + revisão integral E0–E6 para virarem **`audited_full_e0_e6`**.

### 2.1. 33 Personagens atualmente em `phase3_partial`

| Faixa atual coberta | Personagens (ID e nome oficial) | Qtd |
|---|---|---:|
| **E0–E6** | `[1404]` Mydei · `[8008]` Desbravadora (A Recordação) · `[1306]` Sparkle (Novaflare) · `[1303]` Ruan Mei | 4 |
| **E0–E5** | `[1415]` Cyrene · `[1403]` Tribbie · `[1313]` Sunday | 3 |
| **E0–E3** | `[1408]` Phainon · `[1407]` Castorice · `[1409]` Hyacine · `[1412]` Cerydra · `[1309]` Robin · `[1101]` Bronya · `[1308]` Acheron · `[1507]` Mortenax Blade | 8 |
| **Somente E0** | `[1413]` Noite Eterna · `[1414]` Dan Heng - Permansor Terrae · `[1402]` Aglaea · `[1405]` Anaxa · `[1406]` Cipher · `[1410]` Hysilens · `[1005]` Kafka (Novaflare) · `[1307]` Cisne Negro (Novaflare) · `[1217]` Huohuo (Novaflare) · `[1310]` Vaga-lume (Novaflare) · `[1510]` Himeko - Nova · `[1512]` Robin - Summeretto · `[1321]` A Dália · `[1106]` Pela · `[1218]` Jiaoqiu · `[1225]` Fugue · `[1208]` Fu Xuan · `[1401]` A Herta | 18 |

- **61 personagens restantes** seguem em `catalog_only` (fail-closed) até passarem pelos seus lotes.
- **6 titulares `zero_counter` (Energia 0):** `1220` Feixiao, `1308` Acheron, `1407` Castorice, `1408` Phainon, `1415` Cyrene, `1511` Aeon ★ Aha.
- **10 variantes Novaflare mapeadas (60 ranks fortalecidos):** `1004` Welt, `1005` Kafka, `1006` Loba Prateada, `1102` Seele, `1205` Blade, `1212` Jingliu, `1217` Huohuo, `1306` Sparkle, `1307` Cisne Negro, `1310` Vaga-lume.

### 2.2. 28 Cones de Luz com contrato S1–S5 (`phase3_partial`)

`21015`, `21023`, `21032`, `23011`, `23017`, `23019`, `23021`, `23024`, `23026`, `23029`, `23034`, `23036`, `23037`, `23038`, `23039`, `23040`, `23041`, `23042`, `23043`, `23044`, `23048`, `23049`, `23050`, `23051`, `23052`, `23059`, `23060`, `23063`. *(144 cones restantes em `catalog_only`.)*

### 2.3. 20 Conjuntos de Relíquias e Ornamentos (`phase3_partial`)

- **Caverna (10):** `114`, `118`, `119`, `121`, `122`, `123`, `124`, `125`, `127`, `128`.
- **Planares (10):** `302`, `306`, `309`, `310`, `311`, `317`, `319`, `320`, `323`, `328`.
- *(44 conjuntos restantes em `catalog_only`.)*

---

# 3. Método Permanente dos Lotes (Dicionário Mestre e Fontes)

- **Fonte primária de números e textos:** `Lote-XX.md` gerado localmente por `scripts/export-batch.mjs` a partir de `data/catalog.json` (`StarRailRes` `03907e7`).
- **Referência externa obrigatória ao vivo:** **Prydwen** (com apoio pontual de KeqingMains HSR, Game8, `DimbreathBot/TurnBasedGameData`, Project Yatta e Honkai: Star Rail Wiki — ver regras detalhadas na **Seção 6.4**).
- **8 Eixos (45 tags em `js/mechanics-schema.js`):**
  1. Recurso e Energia (`energyModel`, `grantsAllyEnergy`, `scalesWithAllyMaxEnergy`)
  2. Invocações e Memoespíritos (`summonKind`, `grantsSummonToAlly`, `buffsSummon`)
  3. Sobrevivência: PV vs. Escudo (`selfHpDrain`, `teamHpDrain`, `wantsHpLoss`, `convertsHealToCharge`, `providesShield`, `providesMainHeal`, `providesSecondaryHeal`, `reducesDamageTaken`)
  4. Escala e Ramos Condicionais (`primaryScaling`, `buffsAtk`, `buffsHp`, `buffsCrit`, `buffsDamage`, `buffsEffectHitRate`, `hasConditionalBranch`)
  5. Ações e Gatilhos (`actionProfile`, `followUp`, `counterAttack`, `elation`, `breakAttack`)
  6. Ritmo, VEL, Atraso e Aggro (`actionAdvance100`, `teamActionAdvance`, `extraTurn`, `teamSpdAura`, `selfSpeed`, `prefersSlowBuild`, `wantsToBeHit`, `delaysOrFreezesEnemy`)
  7. Território, Zona e Campo (`exclusiveTerritory`, `deploysZoneOrField`, `fieldTicksOnOwnTurn`)
  8. Composição e Pontos de Perícia (`pathRequirement`, `chrysosHeir`, `frequentDebuffer`, `heavySpConsumer`, `spGenerator`, `enablesSuperBreak`, `dotApplier`, `dotDetonator`)
- **3 Níveis de Aviso na Bancada (`js/synergy-rules.js`):** `synergy` (por que ativou/não ativou), `dynamic` (dinâmicas fora do índice estático) e `conflict` (antissinergias como Escudo × Perda de PV, Energia × Energia Zero, Território exclusivo, ATQ × PV, VEL × Poetisa/build lenta e gargalo de SP).
- **Entrega de cada lote:** especificação salva em `docs/lotes/Lote-XX-especificacao.md` nesta branch (`docs/auditoria-lotes`) para execução local no Antigravity/Codex e validação obrigatória com `node scripts/build-catalog.mjs --check`, `node scripts/verify-1to1.mjs` e `node scripts/level0-tests.mjs`.

---

# 4. Painel de Progresso — 19 Lotes de Personagens (A–Z)

Legenda de estado atual no motor: **P** = `phase3_partial` · **C** = `catalog_only`.
- **Especificações rascunhadas em `docs/lotes/`:** **3 / 19 lotes (15 / 94 personagens)** — todas marcadas para revisão independente (ver Seção 6).
- **Implementados e validados no CI (`audited_full_e0_e6`):** **0 / 19 lotes (0 / 94 personagens)**.

| Lote | Personagens (5 por lote; Lote 19 com 4) | Itens especiais / pendências | Status da Auditoria | Especificação |
|---:|---|---|---|---|
| **01** | `[1001]` 7 de Março C · `[1224]` 7 de Março C · `[1321]` A Dália **P** · `[1401]` A Herta **P** · `[1308]` Acheron **P** | EX da Acheron (`131308`) · **Desvio aberto em `1401` + 3 gates ausentes (Seção 6.1)** | ⚠️ Com desvio aberto — requer revisão | [`Lote-01-especificacao.md`](Lote-01-especificacao.md) |
| **02** | `[1511]` Aeon ★ Aha C · `[1402]` Aglaea **P** · `[1405]` Anaxa **P** · `[1015]` Archer C · `[1302]` Argenti C | `151129`/E2 markup · `Elation DMG` fail-closed · Archer `2 SP` · **Sem 2ª revisão independente** | ⚠️ Requer revisão independente | [`Lote-02-especificacao.md`](Lote-02-especificacao.md) |
| **03** | `[1008]` Arlan C · `[1504]` Ashveil C · `[1009]` Asta C · `[1304]` Aventurine C · `[1513]` Aventurine - Veraneio C | `151329` mantém ambos ramos · Arlan `0 SP`/Escudo positivo · E6 `1304` *teammates* · **Revisado 2× após erros (Seção 6.2)** | ⚠️ Revisado após erros — validar | [`Lote-03-especificacao.md`](Lote-03-especificacao.md) |
| **04** | `[1211]` Bailu C · `[1205]` Blade C · `[1315]` Boothill C · `[1101]` Bronya **P** · `[1407]` Castorice **P** | Novaflare (`1205`) · Castorice `#5` (`25%`) e `max_sp` nulo | ⏳ Pendente | `Lote-04-especificacao.md` |
| **05** | `[1412]` Cerydra **P** · `[1406]` Cipher **P** · `[1307]` Cisne Negro **P** · `[1107]` Clara C · `[1415]` Cyrene **P** | Novaflare (`1307`) · Odes/Energia 0 (`1415`) | ⏳ Pendente | `Lote-05-especificacao.md` |
| **06** | `[1002]` Dan Heng C · `[1213]` Dan Heng - Embebidor Lunae C · `[1414]` Dan Heng - Permansor Terrae **P** · `[8002]` Desbravadora (Destruição) C · `[8010]` Desbravadora (Euforia) C | EX Dan Heng IL (`131213`, correção 500% área) · `801029` sem nó | ⏳ Pendente | `Lote-06-especificacao.md` |
| **07** | `[8006]` Desbravadora (Harmonia) C · `[8004]` Desbravadora (Preservação) C · `[8008]` Desbravadora (Recordação) **P** · `[1305]` Dr. Ratio C · `[1505]` Evanescia C | `150529` sem nó · Mem compartilhada (`8008`) | ⏳ Pendente | `Lote-07-especificacao.md` |
| **08** | `[1220]` Feixiao C · `[1208]` Fu Xuan **P** · `[1225]` Fugue **P** · `[1301]` Gallagher C · `[1104]` Gepard C | Energia 0 (`1220`) · Escudo (`1104`) | ⏳ Pendente | `Lote-08-especificacao.md` |
| **09** | `[1509]` Gilgamesh C · `[1210]` Guinaifen C · `[1215]` Hanya C · `[1013]` Herta C · `[1003]` Himeko C | `150909` sem desc e sem nó | ⏳ Pendente | `Lote-09-especificacao.md` |
| **10** | `[1510]` Himeko - Nova **P** · `[1109]` Hook C · `[1217]` Huohuo **P** · `[1409]` Hyacine **P** · `[1410]` Hysilens **P** | Novaflare (`1217`) · Assistência (`1510`) | ⏳ Pendente | `Lote-10-especificacao.md` |
| **11** | `[1314]` Jade C · `[1218]` Jiaoqiu **P** · `[1204]` Jing Yuan C · `[1212]` Jingliu C · `[1005]` Kafka **P** | EX Jing Yuan (`131204`) · Novaflare (`1212`, `1005`) | ⏳ Pendente | `Lote-11-especificacao.md` |
| **12** | `[1222]` Lingsha C · `[1006]` Loba Prateada C · `[1506]` Loba Prateada Nv. 999 C · `[1111]` Luka C · `[1203]` Luocha C | Novaflare (`1006`) · `150629` sem nó · Invocação Fuyuan (`1222`) | ⏳ Pendente | `Lote-12-especificacao.md` |
| **13** | `[1110]` Lynx C · `[1312]` Misha C · `[1507]` Mortenax Blade **P** · `[1223]` Moze C · `[1404]` Mydei **P** | `150709` sem desc · Build lenta/PV (`1404`) | ⏳ Pendente | `Lote-13-especificacao.md` |
| **14** | `[1105]` Natasha C · `[1413]` Noite Eterna **P** · `[1503]` Pearl C · `[1106]` Pela **P** · `[1408]` Phainon **P** | `150329` sem nó · Território/Energia 0 (`1408`) | ⏳ Pendente | `Lote-14-especificacao.md` |
| **15** | `[1201]` Qingque C · `[1317]` Rappa C · `[1508]` Rin Tohsaka C · `[1309]` Robin **P** · `[1512]` Robin - Summeretto **P** | `131714`–`131717` sem nome/desc · E1/E2 (`1512`) | ⏳ Pendente | `Lote-15-especificacao.md` |
| **16** | `[1303]` Ruan Mei **P** · `[1014]` Saber C · `[1108]` Sampo C · `[1102]` Seele C · `[1103]` Serval C | Novaflare (`1102`) | ⏳ Pendente | `Lote-16-especificacao.md` |
| **17** | `[1306]` Sparkle **P** · `[1501]` Sparxie C · `[1313]` Sunday **P** · `[1206]` Sushang C · `[1202]` Tingyun C | Novaflare (`1306`) · `150110`/`150129` sem nó/desc | ⏳ Pendente | `Lote-17-especificacao.md` |
| **18** | `[1112]` Topaz e Dinheirinho C · `[1403]` Tribbie **P** · `[1310]` Vaga-lume **P** · `[1004]` Welt C · `[1214]` Xueyi C | Novaflare (`1310`, `1004`) · Invocação Dinheirinho (`1112`) | ⏳ Pendente | `Lote-18-especificacao.md` |
| **19** | `[1209]` Yanqing C · `[1502]` Yao Guang C · `[1207]` Yukong C · `[1221]` Yunli C | `150229` sem nó · Contra-ataque (`1221`, não é invocação) | ⏳ Pendente | `Lote-19-especificacao.md` |

---

# 5. Etapas Posteriores (Pós-Lote 19)

1. **Cones de Luz (172 itens):** revisão das tags dos 28 já cobertos + auditoria em lotes (8–10 por lote nos 5★; 12–15 nos 4★/3★) para os 144 restantes.
2. **Relíquias e Ornamentos (64 conjuntos):** revisão das tags dos 20 já cobertos + auditoria em 4–5 lotes para os 44 restantes.
3. **Fórmula dedicada de Dano de Euforia (`Elation DMG`):** liberação do cálculo de dano pessoal para personagens da Euforia (a partir do inventário consolidado de todos os lotes).
4. **Aceite Real no Windows (Microsoft Edge):** verificação interativa com os times reais da conta antes de abrir PR e realizar o merge final na `main`.

---

# 6. Registro de Erros, Desvios Abertos, Consulta Externa e Checklist de Revisão Independente (Handoff Gemini → GPT/Codex)

Esta seção documenta explicitamente as falhas cometidas pelo auditor anterior (Gemini) durante a redação dos Lotes 01–03 e as regras de verificação externa, para que o próximo revisor (GPT/Codex) consiga auditar e corrigir tudo sem herdar erros silenciosos.

### 6.1. Desvios ainda ABERTOS (não corrigidos nos arquivos de especificação)

1. **`docs/lotes/Lote-01-especificacao.md` — Semântica incoerente em `[1401]` A Herta:**
   - O arquivo ainda marca `buffsAtk: true` *(+80%/88% ATQ pessoal na Suprema)* e `buffsDamage: true` *(+50% Dano de Gelo pessoal na Perícia Aprimorada)*.
   - Em todos os outros 14 personagens (Lotes 01–03), `buffsAtk`, `buffsHp`, `buffsCrit`, `buffsDamage` e `buffsEffectHitRate` foram usados exclusivamente para **buffs que afetam aliados/equipe**.
   - **Impacto:** `buffsAtk: true` em `[1401]` pode disparar falso alerta de conflito **ATQ × PV** no `synergy-rules.js`.
   - **Ação para o revisor:** alterar para `buffsAtk: false` e `buffsDamage: false` (mantendo `buffsCrit: true` pelos `+80% Dano CRIT` de equipe), após confirmar a convenção definitiva em `js/mechanics-schema.js`.

2. **`docs/lotes/Lote-01-especificacao.md` — 3 gates condicionais faltando em `synergy-rules.js`:**
   - `[1401]` A Herta (`teamSpdAura: true`): falta gate explícito `eidolon >= 4` + restrição a aliados da Erudição para não disparar falso alerta de VEL em E0–E3.
   - `[1224]` 7 de Março (Caça) (`followUp: true`): travado em `action-contract.js`, mas falta gate `eidolon >= 2` em `synergy-rules.js` para não ativar sinergias de Ataque Extra em E0–E1.
   - `[1001]` 7 de Março (Preservação) (`providesSecondaryHeal: true`): falta gate `eidolon >= 6` em `synergy-rules.js` para não sinalizar cura secundária em E0–E5.

3. **Código-fonte real da branch `feat/level0-tags-synergy-foundation` NÃO lido na íntegra durante a redação dos Lotes 01–03:**
   - Durante a auditoria via GitHub MCP, as consultas a `js/mechanics-schema.js`, `js/action-contract.js` e `js/synergy-rules.js` retornaram apenas metadados/SHA sem o corpo do código.
   - **Impacto:** os valores de enum propostos nas especificações (como `primaryScaling: "elation"`, formato exato de `actionProfile`, `pathRequirement`, `countsAsFollowUp`, `auditStatus` e nomes de regras em `synergy-rules.js`) **não foram verificados diretamente contra os contratos de código atuais**.
   - **Ação para o revisor:** abrir e conferir os 3 arquivos reais na branch `feat/level0-tags-synergy-foundation` antes de aceitar qualquer tag ou contrato dos Lotes 01–03.

4. **`docs/lotes/Lote-02-especificacao.md` sem segunda passada independente:**
   - O Lote 02 (`1511` Aeon ★ Aha, `1402` Aglaea, `1405` Anaxa, `1015` Archer, `1302` Argenti) foi salvo em passada única e não passou pelo mesmo pente-fino posterior aplicado ao Lote 03.
   - **Ação para o revisor:** conferir integralmente contra `Lote-02.md` (especialmente gates condicionais de Eidolons/composição, `151129`, custos de SP e escopo `normalized_100` vs. `action_estimate`).

### 6.2. Histórico de erros cometidos no Lote 03 (corrigidos até o commit `65eb6b4`, mas exigem validação independente)

O Lote 03 precisou de **duas revisões adicionais** após ser salvo inicialmente em `8d0c149` por falhas de leitura, aritmética e consistência na primeira entrega. Todos os pontos abaixo já foram reescritos em `docs/lotes/Lote-03-especificacao.md` (`65eb6b4`), mas devem ser conferidos de forma independente:

| Personagem | Erros cometidos nas versões anteriores (`8d0c149` / `2c522ac`) | Estado atual em `65eb6b4` (para validar) |
|---|---|---|
| **`[1513]` Aventurine - Veraneio** | (1) Interpretou `151329` como excludente ao ramo multi-Euforia de `1513102`, ignorando `"também entrará em vigor"`. (2) Não colocou trava contra interpretar `"até 6 vezes"` em `1513103` como `6 × 48%` Dano CRIT. (3) Criou ação `followUp` separada em vez de flag. (4) Deixou `teamSpdAura: true` sem gate em `synergy-rules.js`. | Ambos os ramos de `1513102` mantidos ativos na dupla com `Aeon ★ Aha`; trava fixa `+48%` equipe / `+96%` pessoal em `1513103`; flag `countsAsFollowUp: true` em `151320`/`151321`; gate de `teamSpdAura` condicionado a `151329` ativo. |
| **`[1304]` Aventurine** | (1) Deixou E6 (`130406`) ambíguo quanto a contar a si mesmo. (2) Excluiu erroneamente E4 `+40% DEF` da leitura de *Alavancamento*. (3) Listou multiplicador impossível `192,5%` (`7 × 27,5%` — Talento Nv. 12 só existe no E5, quando E4 já elevou para 10 golpes). (4) Omitiu Técnica `130407` em `dynamic`. | E6 travado em **outros aliados** (*teammates*, `0/50/100/150%`); E4 entra antes de *Alavancamento*; progressão 1-alvo corrigida para `175%` (E0–E3) → `250%` (E4) → `275%` (E5–E6); Técnica `130407` listada em `dynamic`. |
| **`[1008]` Arlan** | (1) Erro aritmético ao testar `1% PV` como `72% / 79,2%` em vez de `71,28% / 78,408%`. (2) Omitiu na Seção 0 que o texto PT-BR não explicita custo `0 SP`. (3) Omitiu rastros `1008102` e `1008103` em `dynamic`. (4) Citou Nv. 10 (`160% → 320%`) no E6, ignorando que E6 já inclui E5 (Nv. 12). | Fórmula/testes corrigidos (`71,28% / 78,408%` em `1% PV`); `0 SP` registrado na Seção 0; rastros adicionados em `dynamic`; E6 fixado em `172,8% → 345,6%`. |
| **`[1504]` Ashveil** | (1) Não distinguiu claramente *Gula* atual (`1504102`, decai na Suprema) vs. *Gula* cumulativa (`150406`, permanente). (2) Não isolou a parcela condicional `+100%/+110%` da Perícia em alvo já *Isca* para `action_estimate`. | Variáveis `gluttonyCurrent` e `gluttonyGained` separadas; parcela condicional da Perícia isolada em `action_estimate` (`200%/220%` base vs. `300%/330%` em alvo já *Isca*). |

### 6.3. Causa-raiz dos erros (para evitar repetição do Lote 04 em diante)

- **Mudança de critério no meio do processo:** semântica de `buffs*` e exigência de gates condicionais foram alteradas entre os Lotes 01, 02 e 03 sem congelamento prévio de um contrato escrito.
- **Commit antes de conferência completa:** as especificações foram gravadas antes de checar texto bruto palavra por palavra (ex.: `"também"` vs. `"em vez disso"`, `"outro aliado"` vs. `"todos os aliados"`), aritmética de casos de borda e progressão real E0→E6.
- **Validação desconectada do código e verificação externa incompleta:** ausência de leitura direta dos arquivos de schema/regras da branch de código e falhas na conferência cruzada do texto EN/externo para tirar dúvidas de ambiguidades antes de fechar o documento.

### 6.4. Autorização e Regra de Consulta Externa (Informações Faltantes e Ambiguidades)

O revisor **PODE E DEVE consultar links e fontes externas ao vivo** sempre que o `Lote-XX.md` ou o catálogo `StarRailRes` PT-BR apresentar lacunas, omissões ou traduções ambíguas — nunca tentar adivinhar comportamento mecânico apenas lendo o PT-BR.

- **Quando pesquisar fora (obrigatório):**
  1. **Dados faltantes no export:** custos implícitos de SP (ex.: `0 SP` do Arlan, `2 SP` do Archer), regras de Energia fixa vs. escalável com Taxa de Regeneração de Energia, parâmetros `#n` ausentes/quebrados (ex.: Castorice `#5 = 25%`), habilidades sem `desc` ou multi-linha sem nó em `level_up_skills` (como habilidades `*29` da Euforia), Eidolons EX e passivas globais.
  2. **Ambiguidades de tradução PT-BR e escopo mecânico:** conferir o texto EN original e o comportamento real em combate para distinguir *"aliado"* vs. *"outro aliado (teammate)"* (ex.: Aventurine E6), efeitos cumulativos (*"também entrará em vigor"*) vs. excludentes, escopo de limites de ativação (ex.: *"até 6 vezes"* em `1513103`), buffs pessoais vs. buffs de equipe, ordem de aplicação de buffs antes de conversões e flags de tipo de dano (`countsAsFollowUp`, `countsAsUltimate`, `countsAsBasic`).
- **Fontes externas indicadas:** **Prydwen** (`prydwen.gg/star-rail/characters/...`), **Honkai: Star Rail Wiki** (Fandom / HoYoWiki, especialmente para texto EN literal e notas de mecânica), **KeqingMains HSR**, **Project Yatta**, **Hakush.in** / **`DimbreathBot/TurnBasedGameData`**, **Game8** e guias atualizados (Mobalytics, Icy Veins, HoYoLAB).
- **Regra de rastreabilidade e política fail-closed:**
  - Manter o texto bruto e os atributos-base do `StarRailRes` (`03907e7`) intactos no catálogo;
  - Registrar na **Seção 0 (`DADOS FALTANTES PARA CONFERÊNCIA DO USUÁRIO`)** do lote e deste índice toda informação suprida ou esclarecida via fonte externa, citando a fonte/URL consultada;
  - Se mesmo após consulta externa não houver confirmação segura de uma fórmula ou valor (ex.: fórmula de `Dano de Euforia`), manter o item em **`partial` (fail-closed)** sem presumir números.
