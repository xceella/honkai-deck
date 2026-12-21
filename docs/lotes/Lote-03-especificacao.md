# 0. DADOS FALTANTES PARA CONFERÊNCIA DO USUÁRIO

Auditoria profunda do **Lote 03** (`1008`, `1504`, `1009`, `1304`, `1513`) com base no arquivo local `Lote-03.md` (`Mar-7th/StarRailRes` PT @ `03907e798b46f9eb109a1f882055cdf49ce3d374`) e conferência externa ao vivo no **Prydwen** (com apoio pontual de Mobalytics, Icy Veins, gacha.gg e HoYoLAB).

Nenhuma lacuna abaixo recebeu valor presumido para liberar cálculo.

| Personagem / Item | Origem | Lacuna / Divergência registrada | Situação e encaminhamento |
|---|---|---|---|
| **[1513] Aventurine - Veraneio** | `character_skills.json` (`151329`) | `151329` (*Faces da Euforia ★ Jogo de Três Cartas*) não tem nó direto em `level_up_skills` e traz 2 linhas (`+15% VEL`, `+1 Fervor/+1 Êxtase` vs. `+25% VEL`, `+2 Fervor/+2 Êxtase`). | **Resolvido mecanicamente via Prydwen + padrão `151102` (Lote 02):** Linha 1 = **Ascensão Nv. 1** (`Aeon ★ Aha E0–E1`) e Linha 2 = **Ascensão Nv. 2** (`Aeon ★ Aha E2+`), ativada apenas quando o Caminho da Euforia ascende e `Aeon ★ Aha` é o único aliado da Euforia. |
| **[1513] Aventurine - Veraneio** | `character_skills.json` (`151321`) | Erro de espaçamento no texto PT-BR oficial (`de21%`, `de22,05%`, `de23,1%`). | Registrado sem alterar o texto bruto do catálogo; não afeta números ou parser. |
| **[1513] Aventurine - Veraneio** | Fórmula de **Dano de Euforia** (`Elation DMG`) | Kit híbrido: Básico/Perícia/Suprema têm parcela Quântica em ATQ, mas o Talento (`40%/44%`, `72%/79,2%`) e as Perícias da Euforia (`151320`, `151321`) são **Dano de Euforia** (não escalam com ATQ nem com Bônus de Dano%). | **Política fail-closed aplicada:** todas as **45 tags** e os **buffs de equipe E0–E6** ficam auditados; o **cálculo de dano pessoal permanece `partial` (`elation_formula_pending`)** até a implementação do módulo dedicado de Dano de Euforia. |
| **[1504] Ashveil** | Divergência `StarRailRes` vs. Prydwen (Nv. 80) | `StarRailRes` `03907e7` lista `PV 853,776 · ATQ 776,16 · DEF 388,08 · VEL 106`, enquanto o card do Prydwen mostra `PV 852 · ATQ 771 · DEF 382 · VEL 106`. | Mantido `StarRailRes` `03907e7` como fonte oficial 1:1 para os atributos-base do aplicativo; anotado para eventual checagem in-game se quiser confirmar. |
| **[1304] Aventurine** | `character_ranks.json` (`130406`) | E6 diz *"Para cada aliado com um Escudo, o Dano causado aumenta em 50%, até um máximo de 150%"*. Em time completo de 4 com Escudo atinge o teto de `+150%` de qualquer modo; em cenários com menos de 4 aliados, conferir se o próprio Aventurine conta como aliado elegível. | Em equipe de 4 com Escudo o teto é `+150%`; para cenário parcial/solo, manter `min(3, outros_ou_aliados)` explícito e sinalizar para eventual teste in-game em solo. |
| **[1008] Arlan e [1009] Asta** | `signature_cones.json` | `semVínculoDeAssinatura` (`1008`, `1009`). | Esperado (4★ sem cone 5★ exclusivo). Nenhuma lacuna de texto ou parâmetro `#n`. |
| **Estruturais esperados (5 personagens)** | `character_skills.json`, `character_skill_trees.json` | 5 `MazeNormal` sem `type_text`, 26 nós de vínculo sem `name`/`desc` (incluindo `1513420`) e 50 nós de propriedade sem `desc`. | Esperado da estrutura do `StarRailRes`; já isolado em `missing-report.json`. |
| **Cones vinculados (`23056`, `23023`, `23064`)** | `data/cone_rules.json` | 45 tags `unreviewed` em cada cone assinatura (`catalog_only`). | Mantidos para a etapa dedicada de Cones (os textos S1–S5 não são exportados no `Lote-03.md`). |

---

# 1. Conferência Externa ao Vivo (Prydwen + Apoio Secundário)

Todas as 5 fichas abaixo foram consultadas ao vivo antes da redação desta especificação:

| Personagem | URLs conferidas | Principais validações mecânicas |
|---|---|---|
| **[1008] Arlan** | `https://www.prydwen.gg/star-rail/characters/arlan` | Perícia **não gasta SP** (consome `15% PV máx`, mínimo `1 PV`); Talento escala linearmente (`0,72%/0,792%` por `1%` de PV perdidos, teto `72%/79,2%`); **depende de Escudos** para sobreviver em PV baixo (não é conflito como Blade/Mydei/Castorice!). |
| **[1504] Ashveil** | `https://www.prydwen.gg/star-rail/characters/ashveil` · `https://mobalytics.gg/honkai-star-rail/characters/ashveil-build-guide` · `https://www.hoyolab.com/article/44343577` | Perícia em alvo que já é *Isca* devolve `+1 SP` (**SP-neutro**); *Isca* conta como penalidade e reduz DEF de todos os inimigos em `40%/44%`; os `8` de Energia do Talento são **fixos** (não escalam com Taxa de Regeneração de Energia); *Primeira Presa* dá `+40% Dano CRIT` à equipe + `+80%` extra em Ataques Extras (`+120%` total para FUA); *Membro Fantasma* é pessoal e exclusivo de Ataque Extra (`+80%` + `10%` por *Gula*, teto `+200%` E0–E1 / `+260%` E2+); E6 reduz `20%` RES e acumula até `30×4% = +120%` Dano pessoal. |
| **[1009] Asta** | `https://www.prydwen.gg/star-rail/characters/asta` | Suprema entrega `+50/+52,8 VEL` para toda a equipe; *Astrometria* até `5` Cargas (`+70%/+77% ATQ` para equipe); *Acender* dá `+18% Dano de Fogo` à equipe; *Faíscas* aplica **Queimadura** no Básico (`80%` chance-base, ativa Arcana da Cisne Negro → `dotApplier: true`). |
| **[1304] Aventurine** | `https://www.prydwen.gg/star-rail/characters/aventurine` | Muito SP-positivo (`spGenerator: true`); Escudo acumulável até `200%`; *Perturbação* na Suprema (`+15%/+16,2% Dano CRIT` recebido em 1 alvo); *Alavancamento* `+2%` Chance de CRIT por `100 DEF` acima de `1600` (teto `+48%` em `4000 DEF`); E1 `+20% Dano CRIT` em aliados com Escudo; E2 `-12% RES` no Básico; E4 `+40% DEF` + `+3` golpes (`7 → 10`); E6 até `+150% Dano` pessoal. |
| **[1513] Aventurine - Veraneio** (`Aventurine • Waveflair`) | `https://www.prydwen.gg/star-rail/characters/aventurine-waveflair` · `https://www.icy-veins.com/honkai-star-rail/aventurine-waveflair-profile` · `https://www.gacha.gg/honkai-star-rail/characters/aventurine-waveflair` | **SP-negativo** (`heavySpConsumer: true`); zero Escudo/Cura (isolar totalmente de `1304`!); *Vasculhe os Sonhos Dourados* acumula `+48%` pessoal + `+48%` equipe (`+96%` total para ele); *Desfrute as Marés Furiosas* tem ramo multi-Euforia (`+20%` Euforia equipe / `+80%` extra pessoal) vs. solo-Euforia (Perícia da Euforia conta como **Ataque Extra**); `151329` estende o ramo solo para quando `Aeon ★ Aha` é o único aliado da Euforia (+ `15%/25% VEL` para equipe); E1 `+24% PEN de RES` é **pessoal**; E4 `18% Ignorar DEF` é **para todos os aliados**; E6 `+25% Galhofa` (`1,25×` final) é pessoal. |

---

# 2. Escopo, Base e Regras de Execução (Antigravity / Codex)

- **Repositório:** `xceella/honkai-deck`
- **Branch de execução:** aplicar sobre a branch de trabalho da rodada (após Lote 02, ou branch `feat/lote-03-characters`). NÃO alterar `main` (`dbbb211`), NÃO abrir PR e NÃO fazer merge sem autorização.
- **Meta de cobertura:**
  - Promover **`1008` Arlan**, **`1504` Ashveil**, **`1009` Asta** e **`1304` Aventurine** para `auditStatus: "audited_full_e0_e6"` com **0 tags `unreviewed`** entre as 45 tags.
  - Promover **`1513` Aventurine - Veraneio** com **0 tags `unreviewed`** (todas as 45 tags auditadas) e suporte/buffs de equipe E0–E6 auditados, mantendo o **dano pessoal em `partial` (`audited_support_elation_pending` / `elation_formula_pending`, fail-closed)** até a implementação do módulo dedicado de Dano de Euforia.
- **Isolamento obrigatório:** nunca misturar **`1304` Aventurine (A Preservação · Imaginário)** com **`1513` Aventurine - Veraneio (A Euforia · Quântico)**.

---

# 3. Auditoria Profunda dos 5 Personagens

## 3.1. `[1008]` Arlan (A Destruição · Raio · 4★ · Energia 110)

- **Status:** `catalog_only` → `audited_full_e0_e6`
- **Assinatura:** sem vínculo revisado (4★ sem cone 5★ exclusivo)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos críticos):** `wantsHpLoss: false` *(**atenção arquitetural!** Arlan drena o próprio PV pela Perícia e **PRECISA de Escudo** para sobreviver com PV baixo — marcar `wantsHpLoss: true` dispararia um conflito falso contra Aventurine/Gepard/7 de Março Preservação!)*; `providesMainHeal: false` e `providesSecondaryHeal: false` (*Ressurgimento* `1008101` é autocura condicional ao derrotar inimigo com `<= 30% PV`); `dotApplier: false` (*Resistência* `1008102` é RES a DoT, não aplica DoT); `frequentDebuffer: false`; `breakAttack: false`; `wantsToBeHit: false`; `buffsAtk: false`; `buffsHp: false`; `buffsDamage: false` (Talento/E1/E6 são pessoais).
  - **Confirmados (via Prydwen):** `selfHpDrain: true` (`15%` PV máx na Perícia, sem gastar SP!), `heavySpConsumer: false` e `spGenerator: false` (neutro em SP), `hasConditionalBranch: true` (porcentagem de PV atual controla Talento, E1 `<= 50%` e E6 `<= 50%`).

### Classificação completa das 45 tags (`1008`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: true`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "atk"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: false`, `buffsDamage: false`, `buffsEffectHitRate: false`, `hasConditionalBranch: true` |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia, Suprema (`basic`, `skill`, `ultimate`), `followUp: false`, `counterAttack: false`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: false`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: false`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1008`)

- **`js/action-contract.js`:** ações elegíveis = `basic`, `skill`, `ultimate`. Bloquear `followUp`.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **Cenário explícito de PV atual (`hpPercent`, nunca assumir teto silenciosamente):**
    - Padrão auditado conservador de janela ativa: **`<= 50%` PV** (ex.: controle selecionável `100%` / `50%` / `1%`, exibido na interface).
    - **Talento *Dor e Raiva* (`100804`):** `(1 - hpRatio) × 72%` (`E0–E4`, Nv. 10) ou `(1 - hpRatio) × 79,2%` (`E5–E6`, Nv. 12), teto em `72%` / `79,2%` (`hpRatio <= 0,01`).
  - **E1 (`100801`):** **`+10% Bônus de Dano` exclusivo da ação `skill`** quando `hpPercent <= 50%` (delta `0` em `basic` e `ultimate`!).
  - **E2 (`100802`):** remove 1 penalidade própria na Perícia/Suprema (`dynamic`).
  - **E3 (`100803`):** Perícia Nv. 12 (`264% ATQ`) e Básico Nv. 7 (`110% ATQ`).
  - **E4 (`100804`):** auto-ressurreição única (`25% PV`) nos 2 primeiros turnos (`dynamic`).
  - **E5 (`100805`):** Suprema Nv. 12 (`345,6%` principal / `172,8%` adjacente) e Talento Nv. 12 (teto `79,2%`).
  - **E6 (`100806`):** quando `hpPercent <= 50%`, **`+20% Bônus de Dano` exclusivo da ação `ultimate`** (delta `0` em `basic`/`skill`!) e eleva o multiplicador de **alvos adjacentes** para igualar o alvo principal (`160% → 320%` Nv. 10 / `172,8% → 345,6%` Nv. 12 — entra SOMENTE em `action_estimate` com escopo `adjacent`/`aoe`, nunca vaza para `normalized_100`).
- **`js/synergy-rules.js`:**
  - `synergy`: **Exceção positiva Escudo × Arlan** — quando Arlan é Carry e há aliado com `providesShield: true` (ex.: Aventurine `1304`, Gepard, 7 de Março Preservação), destacar que Escudo é o sustento ideal para manter Arlan vivo em PV baixo!
  - `conflict` / alerta específico: quando Arlan é Carry e há aliado com `providesMainHeal: true`, alertar que **cura excessiva reduz o Bônus de Dano de *Dor e Raiva* e desativa E1/E6 acima de 50% PV**.
  - `dynamic`: Perícia custa **`0 SP`** (15% PV máx; excelente com suportes SP-negativos como Bronya e Sparkle); E2 limpeza própria; E4 sobrevida nos 2 primeiros turnos; *Ressurgimento* cura `20% PV` ao abater inimigo com `<= 30% PV`.

---

## 3.2. `[1504]` Ashveil (A Caça · Raio · 5★ · Energia 150)

- **Status:** `catalog_only` → `audited_full_e0_e6`
- **Assinatura:** `[23056]` *O Fim de uma Mentira* (`catalog_only`, reservado para etapa de Cones)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `deploysZoneOrField: false`, `wantsToBeHit: false`, `pathRequirement: false`, `heavySpConsumer: false` e `spGenerator: false` (Perícia na *Isca* existente devolve `+1 SP`, tornando-o **SP-neutro**), `buffsAtk: false` (E4 `+40% ATQ` é pessoal), `buffsDamage: false` (*Membro Fantasma* e E6 são pessoais).
  - **Confirmados (via Prydwen + Mobalytics):** `followUp: true`, `frequentDebuffer: true` (*Isca* conta como penalidade + aura de `-40%/44% DEF` em todos os inimigos + E1 Vuln + E6 RES), `buffsCrit: true` (*Primeira Presa* `+40%` Dano CRIT para equipe + `+80%` extra em Ataques Extras = `+120%` total para FUA).

### Classificação completa das 45 tags (`1504`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "atk"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: true` *(+40% Dano CRIT equipe + 80% extra em Ataques Extras)*, `buffsDamage: false`, `buffsEffectHitRate: false`, `hasConditionalBranch: true` *(acúmulos de *Gula*, alvo já ser *Isca*, inimigo `<= 50% PV` no E1)* |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia, Suprema, Ataque Extra (`basic`, `skill`, `ultimate`, `followUp`), `followUp: true`, `counterAttack: false`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: false`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: true`, `heavySpConsumer: false`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1504`)

- **`js/action-contract.js`:** ações elegíveis = `basic`, `skill`, `ultimate`, `followUp`.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **Suporte / aura de equipe (exige *Isca* ou Ashveil em campo):**
    - Perícia (`150402`, *Isca* ativa em campo): **`-40%` (`E0–E4`, Nv. 10) / `-44%` (`E5–E6`, Nv. 12) Redução de DEF** em todos os inimigos (inclui o próprio Ashveil).
    - Rastro *Primeira Presa* (`1504103`): **`+40% Dano CRIT`** em todas as ações da equipe **+** **`+80% Dano CRIT` adicional exclusivo para ações `followUp`** (total `+120%` apenas em Ataque Extra; não vaza para `basic`/`skill`/`ultimate`!).
    - **E1 (`150401`):** **`+24% Vulnerabilidade`** em todos os inimigos (cenário padrão cheio de vida; toggle/cenário `<= 50% PV` eleva para **`+36%`**!).
    - **E6 (`150406`):** **`-20% Redução de RES a Todos os Tipos`** em todos os inimigos enquanto *Isca* existir.
  - **Bônus pessoais de Ashveil (`action` / cenário explícito):**
    - Rastro *Membro Fantasma* (`1504102`, **EXCLUSIVO da ação `followUp`**): **`+80% Bônus de Dano` + `10% × gluttonyStacks`** (teto `12` acúmulos em `E0–E1` = `+200%`; teto `18` acúmulos em **`E2+`** = `+260%`). **Nunca** vaza para `basic`, `skill` ou `ultimate`!
    - **E4 (`150404`):** **`+40% ATQ`** pessoal por 3 rodadas ao usar Suprema.
    - **E6 (`150406`):** **`+4% × gluttonyGained`** (teto `30` = **`+120% Bônus de Dano` pessoal permanente**; manter controle de acúmulos explícito).
    - **E3 (`150403`) / E5 (`150405`):** Suprema Nv. 12 (`440%` / `220%` por bloco de 4 *Gula*), Básico Nv. 7 (`110%`), Perícia Nv. 12 (`-44% DEF`, `220%/110%`), Talento Nv. 12 (`220%`).
    - E2 restaura `35%` da *Gula* consumida no Ataque Extra aprimorado → `dynamic`.
- **`js/synergy-rules.js`:**
  - `synergy`: destaca parcerias com times de alta frequência e Ataque Extra (**Mortenax Blade `1507`**, **Feixiao `1220`**, **Aventurine `1304`**, **Aventurine - Veraneio `1513`** no ramo solo-Euforia) e com **Acheron (`1308`)** (*Isca* e aura de DEF alimentam `frequentDebuffer`).
  - `dynamic`: **8 de Energia fixa** ao aliado atacar *Isca* (não escala com Taxa de Regeneração de Energia!); Perícia na *Isca* existente devolve `+1 SP` (**SP-neutro**); Ataque Extra aprimorado da Suprema consome *Gula* em blocos de 4 e salta para nova *Isca* se houver abate; E2 devolve `35%` da *Gula* consumida; E1 sobe de `24%` para `36%` abaixo de `50% PV`.

---

## 3.3. `[1009]` Asta (A Harmonia · Fogo · 4★ · Energia 120)

- **Status:** `catalog_only` → `audited_full_e0_e6`
- **Assinatura:** sem vínculo revisado (4★ sem cone 5★ exclusivo)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `deploysZoneOrField: false`, `buffsCrit: false`.
  - **Confirmados (via Prydwen):** `teamSpdAura: true` (`+50/+52,8 VEL`), `selfSpeed: true`, `buffsAtk: true` (`+70%/+77% ATQ` em 5 Cargas), `buffsDamage: true` (`+18% Dano de Fogo` via *Acender*), `dotApplier: true` (*Faíscas* `1009101` aplica Queimadura no Básico, confirmado como gatilho de Arcana da Cisne Negro).

### Classificação completa das 45 tags (`1009`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "atk"`, `buffsAtk: true`, `buffsHp: false`, `buffsCrit: false`, `buffsDamage: true` *(+18% Dano de Fogo para aliados)*, `buffsEffectHitRate: false`, `hasConditionalBranch: true` *(acúmulos de Carga `0–5` + elemento Fogo em *Acender*)* |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia (`basic`, `skill`; Suprema sem dano), `followUp: false`, `counterAttack: false`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: true`, `selfSpeed: true`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: false`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: true`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1009`)

- **`js/action-contract.js`:** ações ofensivas elegíveis = `basic`, `skill`. Bloquear `ultimate` e `followUp` como ações de dano.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - *Astrometria* (`100904`, cenário explícito `chargingStacks` `0–5`): **`+14%` (`E0–E2`, Nv. 10) / `+15,4%` (`E3–E6`, Nv. 12) ATQ por Carga** para **todos os aliados** (até **`+70%`** / **`+77%`** em 5 Cargas).
  - *Bênção Astral* (`100903`): **`+50` (`E0–E4`, Nv. 10) / `+52,8` (`E5–E6`, Nv. 12) VEL** em combate para todos os aliados.
  - *Acender* (`1009102`): **`+18% Dano de Fogo`** para todos os aliados — aplicar **SOMENTE se o Carry/ação for do elemento Fogo** (delta `0` para outros elementos!).
  - *Constelação* (`1009103`): `+6% DEF` pessoal por Carga (até `+30%`).
  - E1 (`+1` acerto na Perícia — `action_estimate`), E2 (Cargas não caem na próxima rodada após Suprema — `dynamic`), E3 (Perícia/Talento Nv. 12 → `+77% ATQ`), E4 (`+15% Taxa de Regeneração de Energia` com `>= 2` Cargas — `dynamic`), E5 (Suprema Nv. 12 → `+52,8 VEL`, Básico Nv. 7), E6 (perda de Cargas reduzida de `-3` para `-2`/turno — `dynamic`).
- **`js/synergy-rules.js`:**
  - `synergy`: destaca aliados de **Fogo** (`+18% Dano de Fogo` de *Acender* e mais Cargas via Fraqueza de Fogo) e equipes de **Dano Contínuo** (`dotApplier: true` + `ATQ%` + `VEL`).
  - `conflict` / alerta: se algum aliado usar `prefersSlowBuild: true` ou set `124` (Poetisa), alertar que `+50/+52,8 VEL` em combate altera drasticamente a VEL em luta (embora não quebre o gatilho inicial da Poetisa).
  - `dynamic`: manutenção de Cargas (melhora em E2/E4/E6 e contra inimigos com Fraqueza a Fogo), Queimadura no Básico (`80%` chance-base), e os 4 ricochetes aleatórios da Perícia (`+1` em E1) fora do índice estático.

---

## 3.4. `[1304]` Aventurine (A Preservação · Imaginário · 5★ · Energia 110)

- **Status:** `catalog_only` → `audited_full_e0_e6`
- **Assinatura:** `[23023]` *Destino Inerentemente Injusto* (`catalog_only`, reservado para etapa de Cones)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `wantsToBeHit: false` (ganha *Aposta Cega* quando qualquer aliado escudado é atacado; +1 se for ele, sem exigir aggro dedicado), `buffsDamage: false` (E6 é pessoal), `frequentDebuffer: false` (em E0–E1 aplica apenas *Perturbação* na Suprema; em E2+ ganha `-12% RES` no Básico — registrado em `dynamic` para Acheron!).
  - **Confirmados (via Prydwen):** `providesShield: true`, `primaryScaling: "def"`, `followUp: true`, `buffsCrit: true` (*Perturbação* `+15%/16,2%` Dano CRIT recebido + E1 `+20%` Dano CRIT em aliados escudados), `spGenerator: true`.

### Classificação completa das 45 tags (`1304`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: true`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "def"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: true` *(Perturbação +15%/16,2% e E1 +20% Dano CRIT)*, `buffsDamage: false`, `buffsEffectHitRate: false`, `hasConditionalBranch: true` *(Alavancamento >1600 DEF, E6 por aliado com Escudo)* |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Suprema, Ataque Extra (`basic`, `ultimate`, `followUp`; Perícia sem dano), `followUp: true`, `counterAttack: false`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: false`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: false`, `spGenerator: true`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1304`)

- **`js/action-contract.js`:** ações ofensivas elegíveis = `basic`, `ultimate`, `followUp`. Bloquear `skill` como ação de dano.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - *Alavancamento* (`1304101`, usando `preConv(DEF)` sem realimentação cíclica): `floor(max(0, preConv(DEF) - 1600) / 100) × 2%` (teto **`+48%` Chance de CRIT** em `4000 DEF`). *(Nota: E4 `+40% DEF` aumenta a DEF de combate usada no multiplicador dos ataques em DEF; a leitura de `preConv` permanece congelada conforme Fase 3.)*
  - *Tubarão das Apostas* (`130403`, penalidade *Perturbação*): **`+15%` (`E0–E2`, Nv. 10) / `+16,2%` (`E3–E6`, Nv. 12) Dano CRIT recebido** (ativa para toda a equipe no alvo marcado).
  - **E1 (`130401`):** **`+20% Dano CRIT`** para todos os aliados com *Aposta Fortificada* + Escudo na Suprema (`dynamic`).
  - **E2 (`130402`):** **`-12% Redução de RES a Todos os Tipos`** no alvo atingido pelo Básico (3 rodadas).
  - **E3 (`130403`):** Suprema Nv. 12 (`291,6% DEF`, *Perturbação* **`+16,2%`**) e Básico Nv. 7 (`110% DEF`).
  - **E4 (`130404`):** **`+40% DEF`** pessoal por 2 rodadas + **`+3` golpes** no Ataque Extra do Talento (`7 → 10` golpes em `action_estimate`, `250%/275% DEF` total!).
  - **E5 (`130405`):** Perícia Nv. 12 (`25,6% DEF + 356`) e Talento Nv. 12 (`27,5% DEF`/golpe, `55%` RES a Efeito).
  - **E6 (`130406`):** **`+50% Bônus de Dano` pessoal por aliado com Escudo** (teto **`+150%`** em time completo de 4 escudados).
- **`js/synergy-rules.js`:**
  - `conflict`: **Escudo × Perda de PV** (Mydei, Castorice, Blade, Mortenax Blade — **não** dispara conflito com Arlan `1008`!).
  - `synergy`: **Aventurine × Arlan (`1008`)** (sustentação ideal em PV baixo!) e **Aventurine × Ataques Extras** (*Bingo!* gera até 3 *Aposta Cega*/turno com aliados `followUp: true`).
  - `dynamic`: `+50%/55%` RES a Efeito com Escudo (ajuda a cumprir `30%` de *Quilha Quebrada* `310`); imunidade a Controle (recarga 2 turnos); Escudo acumulável até `200%`; em E2+ (ou com cone `23023`) ganha aplicação de penalidade útil para Acheron; muito SP-positivo.

---

## 3.5. `[1513]` Aventurine - Veraneio (A Euforia · Quântico · 5★ · Energia 130)

- **Status:** `catalog_only` → tags `45/45` auditadas + suporte/buffs E0–E6 auditados + dano pessoal `partial` (*fail-closed* `elation_formula_pending`)
- **Assinatura:** `[23064]` *Surfando a Onda do Verão* (`catalog_only`, reservado para etapa de Cones)
- **Isolamento obrigatório:** separar completamente de `[1304]` Aventurine (Preservação · Imaginário). Zero Escudo/Cura!
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `providesShield: false`, `providesMainHeal: false`, `deploysZoneOrField: false`, `pathRequirement: false` (funciona tanto em mono-Euforia quanto como solo-Euforia de Ataque Extra!), `buffsAtk: false`, `buffsDamage: false`.
  - **Confirmados (via Prydwen):** `primaryScaling: "elation"`, `elation: true`, `heavySpConsumer: true` (SP-negativo — quer usar Perícia todo turno), `buffsCrit: true` (`+48% Dano CRIT` equipe + `+48%` pessoal), `selfSpeed: true` (`+30%/33,6% VEL` na Suprema), `teamSpdAura: true` (condicional a `151329` com `Aeon ★ Aha` único aliado da Euforia + Ascensão), `followUp: true` (condicional a solo-Euforia ou exceção `151329`), `hasConditionalBranch: true`.

### Classificação completa das 45 tags (`1513`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "elation"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: true` *(+48% Dano CRIT equipe + +48% pessoal = +96%)*, `buffsDamage: false`, `buffsEffectHitRate: false`, `hasConditionalBranch: true` |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia, Suprema, Perícia da Euforia (`151320`), Perícia da Euforia Aprimorada (`151321`), + `followUp` condicional a solo-Euforia ou exceção `151329`, `followUp: true` *(condicional)*, `counterAttack: false`, `elation: true`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: true` *(condicional a `151329` com solo `Aeon ★ Aha`)*, `selfSpeed: true`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: true`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1513`)

- **`js/action-contract.js`:** ações elegíveis = `basic`, `skill`, `ultimate`, `elationSkill` (`151320`), `enhancedElationSkill` (`151321`). `followUp` só é elegível quando `1513` for o único personagem da Euforia no time **OU** quando o único aliado da Euforia for `1511` (`Aeon ★ Aha`) com Ascensão ativa (`151329`). Dano pessoal de Euforia bloqueado (`elation_formula_pending`) até o módulo de Dano de Euforia existir.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **Suporte / buffs de equipe (E0–E6):**
    - *Vasculhe os Sonhos Dourados* (`1513103`): **`+48% Dano CRIT`** para todos os aliados (e **`+96%`** total para o próprio `1513`: `+48%` base + `+48%` de equipe).
    - *Desfrute as Marés Furiosas* (`1513102`): se houver outros aliados da Euforia (exceto solo `Aeon ★ Aha` com `151329`), concede **`+20% Atributo de Euforia`** para todos os aliados (`+80%` adicional pessoal = `+100%` total para ele).
    - *Faces da Euforia ★ Jogo de Três Cartas* (`151329`): se `Aeon ★ Aha` for o único aliado da Euforia na equipe (com Ascensão ativa), concede **`+15% VEL`** para todos os aliados (`Aha E0–E1`) ou **`+25% VEL`** (`Aha E2+`), além de habilitar o ramo de Ataque Extra.
    - **E4 (`151304`):** **`18% Ignorar DEF`** para **todos os aliados** por 3 rodadas ao usar Perícia.
  - **Bônus pessoais (exibidos na ficha / preparados para o módulo de Euforia):**
    - Suprema (`151303`): **`+30%` (`E0–E4`) / `+33,6%` (`E5–E6`) `VEL`** por 4 rodadas.
    - *Aliado no Paraíso Perfeito* (`1513101`): `+30%` Euforia em `VEL >= 140` + `1%` por `1 VEL` excedente até `+200` (`340 VEL` = `+230%`).
    - **E1 (`151301`):** **`+24% PEN de RES a Todos os Tipos`** (pessoal) + disparo de `151320` em `10/20/30` Fervor (`dynamic`).
    - **E2 (`151302`):** teto de Fervor `30 → 50`, disparos em `40/50` e `+4` Fervor pós-Perícia da Euforia (`dynamic`).
    - **E6 (`151306`):** **`+25% Galhofa` (`1,25×` final)** no próprio Dano de Euforia + todas as Perícias da Euforia após 2 usos viram `151321` sem gastar Fervor fora do Instante Aha (`dynamic`).
- **`js/synergy-rules.js`:**
  - `synergy`: detecta e explica automaticamente os **3 modos de equipe**:
    1. *Multi-Euforia* (`>= 2` Euforia, não apenas Aha) → `+20%` Euforia equipe / `+100%` pessoal;
    2. *Solo-Euforia (Ataque Extra)* → Perícia da Euforia conta como Ataque Extra (destaca parceria com **Ashveil `1504`**, **Aventurine `1304`**, **Robin `1309`**);
    3. *Dupla com Aeon ★ Aha (`151329`)* → mantém ramo de Ataque Extra + **`+15%/+25% VEL`** de equipe (`Aha E0–E1 / E2+`).
  - `conflict`: **Gargalo de SP** sem `spGenerator: true` (SP-negativo — quer usar Perícia todo turno); alerta de **`Bônus de Dano%`** não afetar a parcela de Dano de Euforia.
  - `dynamic`: checagem de **140 / 340 VEL** (*Aliado no Paraíso Perfeito*), Fervor (`30` base / `50` em E2), *Mandou Bem* (+1 turno de duração), E1 (`10/20/30`) e E6 (sem consumo de Fervor fora do Instante Aha após 2 usos).

---

# 4. Testes Obrigatórios do Lote 3 (`scripts/lote03-tests.mjs`)

1. **Integridade de schema, isolamento e zero `unreviewed`:**
   - `1008`, `1504`, `1009`, `1304` e `1513` com **0 tags `unreviewed`** entre as 45 tags em `data/missing-report.json`.
   - `1304` (`providesShield: true`, `primaryScaling: "def"`) e `1513` (`providesShield: false`, `primaryScaling: "elation"`, `elation: true`) completamente isolados.
2. **`[1008]` Arlan:**
   - `followUp` bloqueado; Talento escala com `hpRatio` (`0%` em `100% PV`, `36%/39,6%` em `50% PV`, `72%/79,2%` em `1% PV`).
   - E1 (`+10%`) aplica-se **somente** em `skill` (`<= 50% PV`); E6 (`+20%`) aplica-se **somente** em `ultimate` (`<= 50% PV`) e iguala multiplicador adjacente ao principal em `action_estimate` (nunca vaza para `normalized_100`).
   - **`1008` + `1304` Aventurine NÃO dispara conflito de Escudo × PV** (dispara `synergy` positiva!); `1008` + aliado `providesMainHeal: true` dispara alerta de cura excessiva.
3. **`[1504]` Ashveil:**
   - Perícia (`-40%/-44% DEF` em E0/E5) e *Primeira Presa* (`+40%` Dano CRIT geral + `+80%` adicional **SOMENTE** em `followUp`, delta `0` do `+80%` em `basic`/`skill`/`ultimate`).
   - *Membro Fantasma* (`+80% + 10%×Gula`, teto `+200%` E0–E1 / `+260%` E2+) aplica-se **somente** em `followUp`.
   - E1 (`+24%` Vuln; `+36%` em `<= 50% PV`), E4 (`+40% ATQ` pessoal), E6 (`-20% RES` equipe + até `+120%` Dano pessoal) geram deltas reais.
4. **`[1009]` Asta:**
   - `ultimate` e `followUp` bloqueados como ações de dano.
   - *Astrometria* entrega `+70%` (E0–E2) / `+77%` (E3+) ATQ em 5 Cargas; *Bênção Astral* entrega `+50` (E0–E4) / `+52,8` (E5+) VEL.
   - *Acender* (`+18% Dano de Fogo`) aplica-se **SOMENTE** em dano de Fogo (delta `0` em outros elementos!).
   - `dotApplier: true` confirmado; `prefersSlowBuild` no time gera alerta de `+50/+52,8 VEL`.
5. **`[1304]` Aventurine:**
   - `skill` bloqueado como ação de dano; *Alavancamento* lê `preConv(DEF)` e trava em `+48%` Chance de CRIT (`>= 4000 DEF`).
   - *Perturbação* (`+15%` E0–E2 / `+16,2%` E3+ Dano CRIT), E1 (`+20% Dano CRIT`), E2 (`-12% RES`), E4 (`+40% DEF` + `7 → 10` golpes em `action_estimate`) e E6 (`+150%` com 4 escudados) geram deltas corretos.
   - `1304` + `1404` Mydei dispara `conflict` de Escudo × Perda de PV; `1304` + `1008` Arlan **não** dispara conflito.
6. **`[1513]` Aventurine - Veraneio:**
   - Suporte entrega `+48% Dano CRIT` à equipe (`+96%` pessoal) e **E4 `18% Ignorar DEF`** à equipe; **E1 `+24% PEN de RES`** e **E6 `+25% Galhofa`** são **pessoais** (delta `0` nos aliados!).
   - `followUp` liberado quando solo-Euforia ou dupla com `1511` (`Aeon ★ Aha` + `151329`), e **bloqueado** quando há outro aliado da Euforia não-Aha.
   - `151329` entrega `+15% VEL` (`Aha E0–E1`) → `+25% VEL` (`Aha E2+`) para toda a equipe.
   - Dano pessoal bloqueado como `partial` (`elation_formula_pending`); sem `spGenerator: true`, dispara `conflict` de gargalo de SP.
7. **Suite integral:** `node scripts/build-catalog.mjs --check`, `node scripts/verify-1to1.mjs` e `node scripts/level0-tests.mjs` verdes, preservando os 12 goldens.

---

# 5. Prompt Pronto para Executar no Antigravity (ou Codex)

```text
TAREFA: Implementar integralmente o LOTE 03 (personagens [1008] Arlan, [1504] Ashveil, [1009] Asta, [1304] Aventurine e [1513] Aventurine - Veraneio) no repositório `xceella/honkai-deck`, seguindo 100% da especificação em `docs/lotes/Lote-03-especificacao.md` (branch `docs/auditoria-lotes`).

REGRAS OBRIGATÓRIAS:
1. Base: partir da branch de trabalho mais recente dos lotes (após Lote 02) e criar `feat/lote-03-characters`. NÃO alterar `main`, NÃO abrir PR e NÃO fazer merge.
2. Isolar completamente `[1304]` Aventurine (Preservação · Imaginário) de `[1513]` Aventurine - Veraneio (Euforia · Quântico).
3. Preencher 100% das 45 tags (zero `unreviewed`) nos 5 personagens: promover `1008`, `1504`, `1009` e `1304` para `audited_full_e0_e6`; para `1513`, auditar tags + buffs de equipe E0–E6 e manter dano pessoal em `partial` (`elation_formula_pending`, fail-closed).
4. Garantir a exceção arquitetural do Arlan (`wantsHpLoss: false` com `selfHpDrain: true`), para que Escudo gere sinergia positiva com Arlan e cura principal gere alerta de redução de dano.
5. Preservar os 12 cenários golden e todas as travas anteriores; não expandir cones/relíquias/outros personagens fora do Lote 03.
6. Adicionar `scripts/lote03-tests.mjs` integrado ao `scripts/verify-1to1.mjs`, regenerar catálogo/manifesto/PWA e provar saída verde de `build-catalog.mjs --check`, `verify-1to1.mjs` e `level0-tests.mjs`.
7. Abrir o relatório final com `0. DADOS FALTANTES PARA CONFERÊNCIA DO USUÁRIO`.
```
