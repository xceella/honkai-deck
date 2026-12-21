# 0. DADOS FALTANTES PARA CONFERÊNCIA DO USUÁRIO

> **Saneamento v33 · 21/12/2026** — A [conferência da Seção 0](SECAO-0-VERIFICACAO.md) prevalece sobre hipóteses anteriores. Cabe ao revisor conferir as fontes. As especificações dos três lotes continuam em revisão e não autorizam promoção automática.

Auditoria profunda e revisada do **Lote 03** (`1008`, `1504`, `1009`, `1304`, `1513`) com base no arquivo local `Lote-03.md` (`Mar-7th/StarRailRes` PT @ `03907e798b46f9eb109a1f882055cdf49ce3d374`) e conferência externa no **Prydwen** (com apoio pontual de Mobalytics, Icy Veins, gacha.gg e HoYoLAB).

Nenhuma lacuna abaixo recebeu valor presumido para liberar cálculo.

| Personagem / Item | Origem | Lacuna / Divergência registrada | Situação e encaminhamento |
|---|---|---|---|
| **[1513] Aventurine - Veraneio** | `character_skills.json` (`151329`) | `151329` (*Faces da Euforia ★ Jogo de Três Cartas*) não tem nó direto em `level_up_skills` e traz 2 linhas (`+15% VEL`, `+1 Fervor/+1 Êxtase` vs. `+25% VEL`, `+2 Fervor/+2 Êxtase`). | **Resolvido mecanicamente pelo texto oficial + padrão `151102` (Lote 02):** Linha 1 = **Ascensão Nv. 1** (`Aeon ★ Aha E0–E1`) e Linha 2 = **Ascensão Nv. 2** (`Aeon ★ Aha E2+`), ativada quando o Caminho da Euforia ascende e `Aeon ★ Aha` é o único aliado da Euforia — mantendo **AMBOS** os ramos de `1513102` ativos simultaneamente (`"também entrará em vigor"`). |
| **[1513] Aventurine - Veraneio** | `character_skills.json` (`151321`) | Erro de espaçamento no texto PT-BR oficial (`de21%`, `de22,05%`, `de23,1%`). | Registrado sem alterar o texto bruto do catálogo; não afeta números ou parser. |
| **[1513] Aventurine - Veraneio** | Fórmula de **Dano de Euforia** (`Elation DMG`) | Kit híbrido: Básico/Perícia/Suprema têm parcela Quântica em ATQ, mas o Talento (`40%/44%`, `72%/79,2%`) e as Perícias da Euforia (`151320`, `151321`) são **Dano de Euforia** (não escalam com ATQ nem com Bônus de Dano%). | **Política fail-closed aplicada:** todas as **45 tags** e os **buffs de equipe E0–E6** ficam auditados; o **cálculo de dano pessoal permanece `partial` (`elation_formula_pending`)** até a implementação do módulo dedicado de Dano de Euforia. |
| **[1008] Arlan** | `character_skills.json` (`100802`) | A descrição PT-BR de *Quebra-Grilhões* não informa explicitamente que a Perícia custa **`0` Pontos de Perícia** (apenas menciona o consumo de `15%` dos PV máximos). | Confirmado via Prydwen (`0 SP` por uso); requisito para o futuro motor de SP e para os avisos `dynamic` sem alterar o texto oficial. |
| **[1504] Ashveil** | Divergência `StarRailRes` vs. Prydwen (Nv. 80) | `StarRailRes` `03907e7` lista `PV 853,776 · ATQ 776,16 · DEF 388,08 · VEL 106`, enquanto o card do Prydwen mostra `PV 852 · ATQ 771 · DEF 382 · VEL 106`. | Mantido `StarRailRes` `03907e7` como fonte oficial 1:1 para os atributos-base do aplicativo; anotado para eventual checagem in-game se quiser confirmar. |
| **[1008] Arlan e [1009] Asta** | `signature_cones.json` | `semVínculoDeAssinatura` (`1008`, `1009`). | Esperado (4★ sem cone 5★ exclusivo). Nenhuma lacuna de texto ou parâmetro `#n`. |
| **Estruturais esperados (5 personagens)** | `character_skills.json`, `character_skill_trees.json` | 5 `MazeNormal` sem `type_text`, 26 nós de vínculo sem `name`/`desc` (incluindo `1513420`) e 50 nós de propriedade sem `desc`. | Esperado da estrutura do `StarRailRes`; já isolado em `missing-report.json`. |
| **Cones vinculados (`23056`, `23023`, `23064`)** | `data/cone_rules.json` | 45 tags `unreviewed` em cada cone assinatura (`catalog_only`). | Mantidos para a etapa dedicada de Cones (os textos S1–S5 não são exportados no `Lote-03.md`). |

---

# 1. Conferência Externa (Prydwen + Apoio Secundário)

| Personagem | URLs conferidas | Principais validações mecânicas |
|---|---|---|
| **[1008] Arlan** | `https://www.prydwen.gg/star-rail/characters/arlan` | Perícia **não gasta SP** (consome `15% PV máx`, mínimo `1 PV`); Talento escala linearmente (`(1 - hpRatio) × 72%` ou `79,2%`); **depende de Escudos** para sobreviver em PV baixo (não é conflito como Blade/Mydei/Castorice!). |
| **[1504] Ashveil** | `https://www.prydwen.gg/star-rail/characters/ashveil` · `https://mobalytics.gg/honkai-star-rail/characters/ashveil-build-guide` · `https://www.hoyolab.com/article/44343577/` | Perícia em alvo que já é *Isca* devolve `+1 SP` (**SP-neutro**) e soma `+100%/+110% ATQ`; *Isca* conta como penalidade e reduz DEF de todos os inimigos em `40%/44%`; os `8` de Energia do Talento são **fixos** (não escalam com Taxa de Regeneração de Energia); *Primeira Presa* dá `+40% Dano CRIT` à equipe (incluindo Ashveil) + `+80%` extra em Ataques Extras (`+120%` total para FUA); *Membro Fantasma* é pessoal e exclusivo de Ataque Extra (`+80%` + `10%` por *Gula* atual, teto `+200%` E0–E1 / `+260%` E2+); E6 reduz `20%` RES e acumula até `30×4% = +120%` Dano pessoal por *Gula* cumulativa ganha. |
| **[1009] Asta** | `https://www.prydwen.gg/star-rail/characters/asta` | Suprema entrega `+50/+52,8 VEL` para toda a equipe; *Astrometria* até `5` Cargas (`+70%/+77% ATQ` para equipe); *Acender* dá `+18% Dano de Fogo` à equipe; *Faíscas* aplica **Queimadura** no Básico (`80%` chance-base → `dotApplier: true`). |
| **[1304] Aventurine** | `https://www.prydwen.gg/star-rail/characters/aventurine` | Muito SP-positivo (`spGenerator: true`); Escudo acumulável até `200%`; *Perturbação* na Suprema (`+15%/+16,2% Dano CRIT` recebido em 1 alvo); *Alavancamento* `+2%` Chance de CRIT por `100 DEF` acima de `1600` (teto `+48%` em `4000 DEF`, lê DEF em combate antes de conversões cruzadas); E1 `+20% Dano CRIT` em aliados com Escudo; E2 `-12% RES` no Básico; E4 `+40% DEF` (aplicado antes do golpe) + `+3` golpes (`7 → 10`); E6 `+50%` por aliado com Escudo, teto `+150%`. A inclusão do titular está em aberto. |
| **[1513] Aventurine - Veraneio** (`Aventurine • Waveflair`) | `https://www.prydwen.gg/star-rail/characters/aventurine-waveflair` · `https://www.icy-veins.com/honkai-star-rail/aventurine-waveflair-profile` · `https://www.gacha.gg/honkai-star-rail/characters/aventurine-waveflair` | **SP-negativo** (`heavySpConsumer: true`); zero Escudo/Cura (isolar totalmente de `1304`!); *Vasculhe os Sonhos Dourados* dá `+48%` pessoal + `+48%` equipe (`+96%` total — o limite de "6 vezes" é do ganho de `+2 Fervor`, NÃO acumula `48% × 6`); *Desfrute as Marés Furiosas* tem ramo multi-Euforia (`+20%` Euforia equipe / `+80%` extra pessoal) vs. solo-Euforia (Perícia da Euforia recebe `countsAsFollowUp: true`); `151329` mantém **AMBOS** os ramos ativos quando `Aeon ★ Aha` é o único aliado da Euforia (+ `15%/25% VEL` equipe); E1 `+24% PEN de RES` é **pessoal**; E4 `18% Ignorar DEF` é **para todos os aliados**; E6 `+25% Galhofa` (`1,25×` final) é pessoal. |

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
  - **Descartados (falsos positivos críticos):** `wantsHpLoss: false` *(**exceção arquitetural!** Arlan drena o próprio PV pela Perícia — que ignora Escudo — e **PRECISA de Escudo** para sobreviver com PV baixo; marcar `wantsHpLoss: true` dispararia um conflito falso contra Aventurine/Gepard/7 de Março Preservação!)*; `providesMainHeal: false` e `providesSecondaryHeal: false` (*Ressurgimento* `1008101` é autocura condicional ao derrotar inimigo com `<= 30% PV`); `dotApplier: false` (*Resistência* `1008102` é RES a DoT, não aplica DoT); `frequentDebuffer: false`; `breakAttack: false`; `wantsToBeHit: false`; `buffsAtk: false`; `buffsHp: false`; `buffsDamage: false` (Talento/E1/E6 são pessoais).
  - **Confirmados:** `selfHpDrain: true` (`15%` PV máx na Perícia, custo `0 SP`), `heavySpConsumer: false` e `spGenerator: false` (neutro em SP), `hasConditionalBranch: true` (porcentagem de PV atual controla Talento, E1 `<= 50%` e E6 `<= 50%`).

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
    - Padrão auditado conservador de janela ativa: **`50%` PV** (controle selecionável `100%` / `50%` / `1%` / `1 PV`, exibido na interface).
    - **Talento *Dor e Raiva* (`100804`):** `Math.min(maxBonus, (1 - hpRatio) × maxBonus)`, onde `maxBonus = 72%` (`E0–E4`, Nv. 10) ou `79,2%` (`E5–E6`, Nv. 12). Valores exatos: em `100% PV` = `0%`; em `50% PV` = **`36%` / `39,6%`**; em `1% PV` (`hpRatio = 0,01`) = **`71,28%` / `78,408%`** (teto `72%` / `79,2%` aproximado apenas em `1 PV` / `hpRatio → 0`).
  - **E1 (`100801`):** **`+10% Bônus de Dano` exclusivo da ação `skill`** quando `hpPercent <= 50%` (delta `0` em `basic` e `ultimate`!).
  - **E2 (`100802`):** remove 1 penalidade própria na Perícia/Suprema (`dynamic`).
  - **E3 (`100803`):** Perícia Nv. 12 (`264% ATQ`) e Básico Nv. 7 (`110% ATQ`).
  - **E4 (`100804`):** auto-ressurreição única (`25% PV`) nos 2 primeiros turnos (`dynamic`).
  - **E5 (`100805`):** Suprema Nv. 12 (`345,6%` principal / `172,8%` adjacente) e Talento Nv. 12 (teto `79,2%`).
  - **E6 (`100806`):** quando `hpPercent <= 50%`, **`+20% Bônus de Dano` exclusivo da ação `ultimate`** (delta `0` em `basic`/`skill`!) e eleva o multiplicador de **alvos adjacentes** para igualar o alvo principal (**`172,8% → 345,6%`** no Nv. 12 garantido pelo E5 — entra SOMENTE em `action_estimate` com escopo `adjacent`/`aoe`, nunca vaza para `normalized_100`).
- **`js/synergy-rules.js`:**
  - `synergy`: **Exceção positiva Escudo × Arlan** — quando Arlan é Carry e há aliado com `providesShield: true` (ex.: Aventurine `1304`, Gepard, 7 de Março Preservação), destacar que Escudo é o sustento ideal para manter Arlan vivo em PV baixo!
  - `conflict` / alerta específico: quando Arlan é Carry e há aliado com `providesMainHeal: true`, alertar que **cura excessiva reduz o Bônus de Dano de *Dor e Raiva* e desativa E1/E6 acima de 50% PV**.
  - `dynamic`: Perícia custa **`0 SP`** (15% PV máx; excelente com suportes SP-negativos como Bronya e Sparkle); *Ressurgimento* (`1008101`) cura `20% PV` ao abater inimigo com `<= 30% PV`; *Resistência* (`1008102`) concede `+50%` resistência a penalidades de Dano Contínuo; *Repulsa* (`1008103`) anula 1 golpe não-DoT ao entrar em combate com `<= 50% PV`; E2 limpeza própria; E4 sobrevida nos 2 primeiros turnos.

---

## 3.2. `[1504]` Ashveil (A Caça · Raio · 5★ · Energia 150)

- **Status:** `catalog_only` → `audited_full_e0_e6`
- **Assinatura:** `[23056]` *O Fim de uma Mentira* (`catalog_only`, reservado para etapa de Cones)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `deploysZoneOrField: false`, `wantsToBeHit: false`, `pathRequirement: false`, `heavySpConsumer: false` e `spGenerator: false` (Perícia na *Isca* existente devolve `+1 SP`, tornando-o **SP-neutro**), `buffsAtk: false` (E4 `+40% ATQ` é pessoal), `buffsDamage: false` (*Membro Fantasma* e E6 são pessoais).
  - **Confirmados:** `followUp: true`, `frequentDebuffer: true` (*Isca* conta como penalidade reaplicável pela Perícia/Suprema/abate + aura de `-40%/44% DEF` em todos os inimigos + E1 Vuln + E6 RES), `buffsCrit: true` (*Primeira Presa* `+40%` Dano CRIT para todos os aliados + `+80%` extra em Ataques Extras = `+120%` total para FUA).

### Classificação completa das 45 tags (`1504`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "atk"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: true` *(+40% Dano CRIT equipe + 80% extra em Ataques Extras)*, `buffsDamage: false`, `buffsEffectHitRate: false`, `hasConditionalBranch: true` *(acúmulos atuais de *Gula* em `1504102`, cumulativos em `150406`, alvo já ser *Isca*, inimigo `<= 50% PV` no E1)* |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia, Suprema, Ataque Extra (`basic`, `skill`, `ultimate`, `followUp`), `followUp: true`, `counterAttack: false`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: false`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: true`, `heavySpConsumer: false`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1504`)

- **`js/action-contract.js`:** ações elegíveis = `basic`, `skill`, `ultimate`, `followUp`.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **Suporte / aura de equipe (exige *Isca* ou Ashveil em campo; aplica-se também ao próprio Ashveil):**
    - Perícia (`150402`, *Isca* ativa em campo): **`-40%` (`E0–E4`, Nv. 10) / `-44%` (`E5–E6`, Nv. 12) Redução de DEF** em todos os inimigos.
    - Rastro *Primeira Presa* (`1504103`): **`+40% Dano CRIT`** em todas as ações da equipe **+** **`+80% Dano CRIT` adicional exclusivo para ações `followUp`** (total `+120%` apenas em Ataque Extra; não vaza para `basic`/`skill`/`ultimate`!).
    - **E1 (`150401`):** **`+24% Vulnerabilidade`** em todos os inimigos (cenário padrão `> 50% PV`; cenário/toggle `<= 50% PV` eleva para **`+36%`**, não somando `24 + 36`!).
    - **E6 (`150406`):** **`-20% Redução de RES a Todos os Tipos`** em todos os inimigos enquanto *Isca* existir.
  - **Bônus pessoais de Ashveil (separar *Gula* atual vs. *Gula* cumulativa!):**
    - Rastro *Membro Fantasma* (`1504102`, **EXCLUSIVO da ação `followUp`**): **`+80% Bônus de Dano` + `10% × gluttonyCurrent`** (acúmulos **possuídos no momento**, que oscilam quando a Suprema consome de 4 em 4; teto `12` em `E0–E1` = `+200%`; teto `18` em **`E2+`** = `+260%`; manter cenário explícito para `gluttonyCurrent`). **Nunca** vaza para `basic`, `skill` ou `ultimate`!
    - **E4 (`150404`):** **`+40% ATQ`** pessoal por 3 rodadas ao usar Suprema.
    - **E6 (`150406`):** **`+4% × gluttonyGained`** (total **cumulativo ganho na batalha**, não cai ao consumir *Gula*; teto `30` = **`+120% Bônus de Dano` pessoal em todas as ações**; manter controle explícito para `gluttonyGained`).
    - **E3 (`150403`) / E5 (`150405`) e `action_estimate`:**
      - Perícia (`skill` em `action_estimate`): `200%` (`220%` em E5+) base + parcela condicional de `+100%` (`+110%` em E5+) se o alvo já for *Isca* (total `300%` / `330%`), isolada de `normalized_100`.
      - Suprema (`ultimate` em `action_estimate`): `400%` (`440%` em E3+) + blocos de 4 *Gula* do Ataque Extra aprimorado (`200%` / `220%` em E3+), isolados de `normalized_100`.
      - Básico Nv. 7 (`110%` em E3+); Talento Nv. 12 (`220%` no FUA base em E5+).
    - E2 restaura `35%` da *Gula* consumida no Ataque Extra aprimorado → `dynamic`.
- **`js/synergy-rules.js`:**
  - `synergy`: destaca parcerias com times de alta frequência e Ataque Extra (**Mortenax Blade `1507`**, **Feixiao `1220`**, **Aventurine `1304`**, **Aventurine - Veraneio `1513`** no ramo solo-Euforia/Aha) e com **Acheron (`1308`)** (*Isca* e aura de DEF).
  - `dynamic`: **8 de Energia fixa** ao aliado atacar *Isca* (não escala com Taxa de Regeneração de Energia!); Perícia na *Isca* existente devolve `+1 SP` (**SP-neutro**); esclarecer que apenas Perícia, Suprema, auto-reaplicação de *Isca* e cone assinatura (`23056`) aplicam penalidades (o Ataque Extra e o Básico não aplicam); Ataque Extra aprimorado da Suprema consome *Gula* em blocos de 4 e salta para nova *Isca* se houver abate; E2 devolve `35%` da *Gula* consumida; E1 sobe de `24%` para `36%` abaixo de `50% PV`.

---

## 3.3. `[1009]` Asta (A Harmonia · Fogo · 4★ · Energia 120)

- **Status:** `catalog_only` → `audited_full_e0_e6`
- **Assinatura:** sem vínculo revisado (4★ sem cone 5★ exclusivo)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `deploysZoneOrField: false`, `buffsCrit: false`.
  - **Confirmados:** `teamSpdAura: true` (`+50/+52,8 VEL`), `selfSpeed: true`, `buffsAtk: true` (`+70%/+77% ATQ` em 5 Cargas), `buffsDamage: true` (`+18% Dano de Fogo` via *Acender*), `dotApplier: true` (*Faíscas* `1009101` aplica Queimadura no Básico).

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
  - E1 (`+1` acerto na Perícia — `action_estimate` em 1 alvo: `250%` E0 → `300%` E1–E2 → `330%` E3+; `dynamic` em múltiplos alvos), E2 (Cargas não caem na próxima rodada após Suprema — `dynamic`), E3 (Perícia/Talento Nv. 12 → `+77% ATQ`), E4 (`+15% Taxa de Regeneração de Energia` com `>= 2` Cargas — `dynamic`), E5 (Suprema Nv. 12 → `+52,8 VEL`, Básico Nv. 7), E6 (perda de Cargas reduzida de `-3` para `-2`/turno — `dynamic`).
- **`js/synergy-rules.js`:**
  - `synergy`: destaca aliados de **Fogo** (`+18% Dano de Fogo` de *Acender* e mais Cargas via Fraqueza de Fogo) e equipes de **Dano Contínuo** (`dotApplier: true` + `ATQ%` + `VEL`).
  - `conflict` / alerta: **ATQ × PV** (automático via `buffsAtk: true` contra escaladores de PV); se algum aliado usar `prefersSlowBuild: true` ou set `124` (Poetisa), alertar que `+50/+52,8 VEL` em combate altera drasticamente a VEL em luta (embora não quebre o gatilho pré-combate da Poetisa).
  - `dynamic`: manutenção de Cargas (melhora em E2/E4/E6 e contra inimigos com Fraqueza a Fogo), Queimadura no Básico (`80%` chance-base), e os 4 ricochetes aleatórios da Perícia (`+1` em E1) fora do índice estático.

---

## 3.4. `[1304]` Aventurine (A Preservação · Imaginário · 5★ · Energia 110)

- **Status:** `catalog_only` → `audited_full_e0_e6`
- **Assinatura:** `[23023]` *Destino Inerentemente Injusto* (`catalog_only`, reservado para etapa de Cones)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `wantsToBeHit: false` (ganha *Aposta Cega* quando qualquer aliado escudado é atacado; +1 se for ele, sem exigir aggro dedicado), `buffsDamage: false` (E6 é pessoal), `frequentDebuffer: false` (em E0–E1 aplica apenas *Perturbação* na Suprema; em E2+ ganha `-12% RES` no Básico — registrado em `dynamic` para Acheron!).
  - **Confirmados:** `providesShield: true`, `primaryScaling: "def"`, `followUp: true`, `buffsCrit: true` (*Perturbação* `+15%/16,2%` Dano CRIT recebido + E1 `+20%` Dano CRIT em aliados escudados), `spGenerator: true`.

### Classificação completa das 45 tags (`1304`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: true`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "def"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: true` *(Perturbação +15%/16,2% e E1 +20% Dano CRIT)*, `buffsDamage: false`, `buffsEffectHitRate: false`, `hasConditionalBranch: true` *(Alavancamento >1600 DEF, E6 por outro aliado com Escudo)* |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Suprema, Ataque Extra (`basic`, `ultimate`, `followUp`; Perícia sem dano), `followUp: true`, `counterAttack: false`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: false`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: false`, `spGenerator: true`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1304`)

- **`js/action-contract.js`:** ações ofensivas elegíveis = `basic`, `ultimate`, `followUp`. Bloquear `skill` como ação de dano.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - *Alavancamento* (`1304101`): `Math.min(48, Math.floor(Math.max(0, defAntesDeConversoes - 1600) / 100) × 2)%` (teto **`+48%` Chance de CRIT** em `4000 DEF`). Como E4 (`+40% DEF`) é buff próprio de atributo (não conversão cíclica) e é aplicado **antes** do golpe do Talento, ele entra em `defAntesDeConversoes` (contribuindo para *Alavancamento* caso Aventurine esteja abaixo de `4000 DEF`, sem gerar realimentação cíclica).
  - *Tubarão das Apostas* (`130403`, penalidade *Perturbação* em 1 inimigo): **`+15%` (`E0–E2`, Nv. 10) / `+16,2%` (`E3–E6`, Nv. 12) Dano CRIT recebido** (ativa para toda a equipe no alvo marcado).
  - **E1 (`130401`):** **`+20% Dano CRIT`** para todos os aliados com *Aposta Fortificada* (incluindo o próprio Aventurine) + Escudo na Suprema (`dynamic`).
  - **E2 (`130402`):** **`-12% Redução de RES a Todos os Tipos`** no alvo atingido pelo Básico (3 rodadas).
  - **E3 (`130403`):** Suprema Nv. 12 (`291,6% DEF`, *Perturbação* **`+16,2%`**) e Básico Nv. 7 (`110% DEF`).
  - **E4 (`130404`):** **`+40% DEF`** pessoal por 2 rodadas (aplicado antes do Ataque Extra) + **`+3` golpes** no Ataque Extra do Talento (`7 → 10` golpes aleatórios: em `action_estimate` **alvo único**, progressão exata é **`175%` DEF** em E0–E3 [`7×25%`] → **`250%` DEF** em E4 [`10×25%`] → **`275%` DEF** em E5–E6 [`10×27,5%`]; em múltiplos alvos, os golpes são ricochete aleatório e ficam em `dynamic`).
  - **E5 (`130405`):** Perícia Nv. 12 (`25,6% DEF + 356`) e Talento Nv. 12 (`27,5% DEF`/golpe, `55%` RES a Efeito).
  - **E6 (`130406`)** concedendo 50% por aliado com Escudo até 150%. O próprio escudo e os Memoespíritos exigem prova isolada. Manter parcial.
- **`js/synergy-rules.js`:**
  - `conflict`: **Escudo × Perda de PV** (Mydei, Castorice, Blade, Mortenax Blade — **não** dispara conflito com Arlan `1008`!).
  - `synergy`: **Aventurine × Arlan (`1008`)** (sustentação ideal em PV baixo!) e **Aventurine × Ataques Extras** (*Bingo!* gera até 3 *Aposta Cega*/turno com aliados `followUp: true`).
  - `dynamic`: Técnica *O Vermelho ou o Preto* (`130407`: `+24% / +36% / +60% DEF` probabilístico por 3 rodadas para todos os aliados, fora do índice estático); `+50%/55%` RES a Efeito com Escudo (ajuda a cumprir `30%` de *Quilha Quebrada* `310`); imunidade a Controle (recarga 2 turnos); Escudo acumulável até `200%`; em E2+ (ou com cone `23023`) ganha aplicação de penalidade útil para Acheron; muito SP-positivo.

---

## 3.5. `[1513]` Aventurine - Veraneio (A Euforia · Quântico · 5★ · Energia 130)

- **Status:** `catalog_only` → tags `45/45` auditadas + suporte/buffs E0–E6 auditados + dano pessoal `partial` (*fail-closed* `elation_formula_pending`)
- **Assinatura:** `[23064]` *Surfando a Onda do Verão* (`catalog_only`, reservado para etapa de Cones)
- **Isolamento obrigatório:** separar completamente de `[1304]` Aventurine (Preservação · Imaginário). Zero Escudo/Cura!
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `providesShield: false`, `providesMainHeal: false`, `deploysZoneOrField: false`, `pathRequirement: false` (funciona em mono-Euforia, solo-Euforia e dupla com Aeon ★ Aha!), `buffsAtk: false`, `buffsDamage: false`.
  - **Confirmados:** `primaryScaling: "elation"`, `elation: true`, `heavySpConsumer: true` (SP-negativo — quer usar Perícia todo turno), `buffsCrit: true` (`+48% Dano CRIT` equipe + `+48%` pessoal), `selfSpeed: true` (`+30%/33,6% VEL` na Suprema), `teamSpdAura: true` (condicional a `151329` com `Aeon ★ Aha` único aliado da Euforia + Ascensão — **com gate explícito em `synergy-rules.js`**), `followUp: true` (condicional: `151320`/`151321` recebem `countsAsFollowUp: true` quando solo-Euforia ou dupla com `Aeon ★ Aha` via `151329`), `hasConditionalBranch: true`.

### Classificação completa das 45 tags (`1513`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "elation"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: true` *(+48% Dano CRIT equipe + +48% pessoal = +96%)*, `buffsDamage: false`, `buffsEffectHitRate: false`, `hasConditionalBranch: true` |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia, Suprema, Perícia da Euforia (`151320`), Perícia da Euforia Aprimorada (`151321`) — com `countsAsFollowUp: true` em `151320`/`151321` quando solo-Euforia ou dupla `Aeon ★ Aha` (`151329`), `followUp: true` *(condicional via `countsAsFollowUp`)*, `counterAttack: false`, `elation: true`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: true` *(condicional a `151329` com solo `Aeon ★ Aha`, travado por gate em `synergy-rules.js`)*, `selfSpeed: true`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: true`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1513`)

- **`js/action-contract.js`:** ações elegíveis = `basic`, `skill`, `ultimate`, `elationSkill` (`151320`), `enhancedElationSkill` (`151321`). **NÃO criar botão separado de `followUp`:** quando `1513` for o único personagem da Euforia no time **OU** quando o único aliado da Euforia for `1511` (`Aeon ★ Aha`) com Ascensão ativa (`151329`), as ações `elationSkill` e `enhancedElationSkill` recebem a flag `countsAsFollowUp: true` (passando a herdar buffs de Ataque Extra como Ashveil `+80%` e Robin `+25%`). Dano pessoal bloqueado (`elation_formula_pending`) até o módulo de Dano de Euforia existir.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **Suporte / buffs de equipe (E0–E6):**
    - *Vasculhe os Sonhos Dourados* (`1513103`) concede 48% de Dano CRIT pessoal. Após a ação elegível, 48% para a equipe por 3 rodadas e +2 Fervor. Limite de 6 ativações reiniciado pela Perícia. O alcance do limite precisa de teste. Não multiplicar o bônus por seis.
    - *Desfrute as Marés Furiosas* (`1513102`): se houver **qualquer outro aliado da Euforia** na equipe (**INCLUINDO** a dupla com `Aeon ★ Aha`!), concede **`+20% Atributo de Euforia`** para todos os aliados (`+80%` adicional pessoal = `+100%` total para `1513`).
    - *Faces da Euforia ★ Jogo de Três Cartas* (`151329`): se `Aeon ★ Aha` for o único aliado da Euforia na equipe (com Ascensão ativa), **MANTÉM** o bônus acima (`+20%` equipe / `+80%` pessoal) **E TAMBÉM** ativa o ramo solo-Euforia (`countsAsFollowUp: true` em `151320`/`151321`) + **`+15% VEL`** para todos os aliados (`Aha E0–E1`) ou **`+25% VEL`** (`Aha E2+`).
    - **E4 (`151304`):** **`18% Ignorar DEF`** para **todos os aliados** por 3 rodadas ao usar Perícia.
  - **Bônus pessoais (exibidos na ficha / preparados para o módulo de Euforia):**
    - Suprema (`151303`): **`+30%` (`E0–E4`) / `+33,6%` (`E5–E6`) `VEL`** por 4 rodadas.
    - *Aliado no Paraíso Perfeito* (`1513101`): lê a **VEL em combate** (incluindo `+30%/33,6%` da Suprema e `+15%/25%` de `151329`, sem ciclo pois Euforia não volta para VEL): `+30%` Euforia em `VEL >= 140` + `1%` por `1 VEL` excedente até `+200` (`340 VEL` = `+230%`).
    - **E1 (`151301`):** **`+24% PEN de RES a Todos os Tipos`** (**pessoal**) + disparo de `151320` em `10/20/30` Fervor (`dynamic`).
    - **E2 (`151302`):** teto de Fervor `30 → 50`, disparos em `40/50` e `+4` Fervor pós-Perícia da Euforia (`dynamic`).
    - **E6 (`151306`):** **`+25% Galhofa` (`1,25×` final)** no próprio Dano de Euforia + todas as Perícias da Euforia após 2 usos viram `151321` sem gastar Fervor fora do Instante Aha (`dynamic`).
- **`js/synergy-rules.js`:**
  - `synergy`: detecta e explica automaticamente os **3 modos de equipe**:
    1. *Multi-Euforia* (`>= 2` aliados da Euforia além dele, ou `1` aliado da Euforia que não seja Aha) → `+20%` Euforia equipe / `+100%` pessoal (`countsAsFollowUp: false`);
    2. *Solo-Euforia (Ataque Extra)* → `151320`/`151321` ganham `countsAsFollowUp: true` (destaca parceria com **Ashveil `1504`**, **Aventurine `1304`**, **Robin `1309`**);
    3. *Dupla com Aeon ★ Aha (`151329`)* → **AMBOS ativos** (`+20%` Euforia equipe / `+100%` pessoal **+** `countsAsFollowUp: true` **+** **`+15%/+25% VEL`** de equipe em `Aha E0–E1 / E2+`).
  - **Gate de `teamSpdAura` (anti-falso positivo):** o alerta de `teamSpdAura` contra aliados `prefersSlowBuild: true` só dispara quando `151329` estiver realmente ativo (dupla exclusiva com `Aeon ★ Aha`); sem `Aeon ★ Aha` (ou com 3+ Euforia), `1513` **não** gera alerta de aura de VEL de equipe.
  - `conflict`: **Gargalo de SP** sem `spGenerator: true` (SP-negativo — quer usar Perícia todo turno); alerta de **`Bônus de Dano%`** não afetar a parcela de Dano de Euforia.
  - `dynamic`: checagem de **140 / 340 VEL em combate** (*Aliado no Paraíso Perfeito*), Fervor (`30` base / `50` em E2), *Mandou Bem* (+1 turno de duração), E1 (`10/20/30`) e E6 (sem consumo de Fervor fora do Instante Aha após 2 usos).

---

# 4. Testes Obrigatórios do Lote 3 (`scripts/lote03-tests.mjs`)

1. **Integridade de schema, isolamento e zero `unreviewed`:**
   - `1008`, `1504`, `1009`, `1304` e `1513` com **0 tags `unreviewed`** entre as 45 tags em `data/missing-report.json`.
   - `1304` (`providesShield: true`, `primaryScaling: "def"`) e `1513` (`providesShield: false`, `primaryScaling: "elation"`, `elation: true`) completamente isolados.
2. **`[1008]` Arlan:**
   - `followUp` bloqueado; Talento escala com `(1 - hpRatio) × 72%` / `79,2%`: **`0%`** em `100% PV`, **`36% / 39,6%`** em `50% PV`, **`71,28% / 78,408%`** em `1% PV` (e teto `72% / 79,2%` apenas em `1 PV` / `hpRatio → 0`).
   - E1 (`+10%`) aplica-se **somente** em `skill` (`<= 50% PV`); E6 (`+20%`) aplica-se **somente** em `ultimate` (`<= 50% PV`) e eleva multiplicador adjacente para `345,6%` em `action_estimate` (nunca vaza para `normalized_100`).
   - **`1008` + `1304` Aventurine NÃO dispara conflito de Escudo × PV** (dispara `synergy` positiva!); `1008` + aliado `providesMainHeal: true` dispara alerta de cura excessiva.
3. **`[1504]` Ashveil:**
   - Perícia (`-40%/-44% DEF` em E0/E5; `action_estimate` `200%/220%` base vs. `300%/330%` em alvo já *Isca*) e *Primeira Presa* (`+40%` Dano CRIT geral + `+80%` adicional **SOMENTE** em `followUp`, delta `0` do `+80%` em `basic`/`skill`/`ultimate`).
   - *Membro Fantasma* (`+80% + 10% × gluttonyCurrent`, teto `+200%` E0–E1 / `+260%` E2+) aplica-se **somente** em `followUp`.
   - E1 (`+24%` Vuln; sobe para `+36%` — não `+60%` — em `<= 50% PV`), E4 (`+40% ATQ` pessoal), E6 (`-20% RES` equipe + `+4% × gluttonyGained` até `+120%` Dano pessoal em todas as ações) geram deltas reais.
4. **`[1009]` Asta:**
   - `ultimate` e `followUp` bloqueados como ações de dano.
   - *Astrometria* entrega `+70%` (E0–E2) / `+77%` (E3+) ATQ em 5 Cargas; *Bênção Astral* entrega `+50` (E0–E4) / `+52,8` (E5+) VEL.
   - *Acender* (`+18% Dano de Fogo`) aplica-se **SOMENTE** em dano de Fogo (delta `0` em outros elementos!).
   - `dotApplier: true` confirmado; `prefersSlowBuild` no time gera alerta de `+50/+52,8 VEL`.
5. **`[1304]` Aventurine:**
   - `skill` bloqueado como ação de dano; *Alavancamento* trava em `+48%` Chance de CRIT (`>= 4000 DEF`) e considera E4 `+40% DEF` quando abaixo de `4000 DEF`.
   - *Perturbação* (`+15%` E0–E2 / `+16,2%` E3+ Dano CRIT), E1 (`+20% Dano CRIT`), E2 (`-12% RES`), E4 (`+40% DEF` + `action_estimate` 1-alvo: `175%` E0–E3 → `250%` E4 → `275%` E5–E6).
   - E6 (`130406`) exige prova em solo com e sem Escudo antes de fixar o primeiro degrau.
   - `1304` + `1404` Mydei dispara `conflict` de Escudo × Perda de PV; `1304` + `1008` Arlan **não** dispara conflito.
6. **`[1513]` Aventurine - Veraneio:**
   - *Vasculhe os Sonhos Dourados* só após a ativação entrega **`+48%` Dano CRIT** à equipe (`+96%` pessoal, nunca `6 × 48%`); **E4 `18% Ignorar DEF`** aplica na equipe; **E1 `+24% PEN de RES`** e **E6 `+25% Galhofa`** são **pessoais** (delta `0` nos aliados!).
   - `151320`/`151321` ganham `countsAsFollowUp: true` quando solo-Euforia **OU** dupla com `1511` (`Aeon ★ Aha` + `151329`), e ficam `countsAsFollowUp: false` quando há outro aliado da Euforia não-Aha (ou 3+ Euforia).
   - Na dupla `1513` + `1511` (`Aeon ★ Aha` com Ascensão), **AMBOS** os ramos ficam ativos (`+20%` Euforia equipe / `+100%` pessoal **+** `countsAsFollowUp: true` **+** `+15% VEL` em `Aha E0–E1` / `+25% VEL` em `Aha E2+`).
   - Gate de `teamSpdAura`: `1513` + `prefersSlowBuild` **NÃO** dispara alerta de VEL de equipe sem `Aeon ★ Aha` (dispara somente quando `151329` está ativo).
   - Dano pessoal bloqueado como `partial` (`elation_formula_pending`); sem `spGenerator: true`, dispara `conflict` de gargalo de SP.
7. **Suite integral:** `node scripts/build-catalog.mjs --check`, `node scripts/verify-1to1.mjs` e `node scripts/level0-tests.mjs` verdes, preservando os 12 goldens.

---

# 5. Prompt Pronto para Executar no Antigravity (ou Codex)

```text
TAREFA: Implementar integralmente o LOTE 03 (personagens [1008] Arlan, [1504] Ashveil, [1009] Asta, [1304] Aventurine e [1513] Aventurine - Veraneio) no repositório `xceella/honkai-deck`, seguindo 100% da especificação revisada em `docs/lotes/Lote-03-especificacao.md` (branch `fix/saneamento-auditoria-secao-zero`).

Antes de implementar, o assistente confere a Seção 0 em docs/lotes/SECAO-0-VERIFICACAO.md e reabre as fontes. Aplicar as correções desta revisão. Divergências sem prova permanecem parciais, mesmo se uma meta abaixo pedir promoção integral.

REGRAS OBRIGATÓRIAS:
1. Base: partir da branch de trabalho mais recente dos lotes (após Lote 02) e criar `feat/lote-03-characters`. NÃO alterar `main`, NÃO abrir PR e NÃO fazer merge.
2. Isolar completamente `[1304]` Aventurine (Preservação · Imaginário) de `[1513]` Aventurine - Veraneio (Euforia · Quântico).
3. Preencher 100% das 45 tags (zero `unreviewed`) nos 5 personagens: promover `1008`, `1504`, `1009` e `1304` para `audited_full_e0_e6`; para `1513`, auditar tags + buffs de equipe E0–E6 e manter dano pessoal em `partial` (`elation_formula_pending`, fail-closed).
4. Atenção redobrada às regras revisadas:
   - Arlan (`1008`): `wantsHpLoss: false` com `selfHpDrain: true` (Escudo = sinergia positiva, Cura principal = alerta); Talento `(1 - hpRatio) × 72%/79,2%`.
   - Aventurine (`1304`): manter a regra de inclusão no E6 parcial até prova; E4 `+40% DEF` entra antes de *Alavancamento* e `action_estimate` 1-alvo progride `175%` (E0–E3) → `250%` (E4) → `275%` (E5–E6).
   - Aventurine - Veraneio (`1513`): na dupla exclusiva com `Aeon ★ Aha` (`151329`), AMBOS os ramos de `1513102` ficam ativos (`+20%/+80%` Euforia + `countsAsFollowUp: true` em `151320`/`151321` + `+15%/+25% VEL` equipe); em `1513103`, manter o escopo do limite de seis ativações em aberto (nunca `6 × 48%` Dano CRIT); travar alerta `teamSpdAura` em `synergy-rules.js` para só disparar com `151329` ativo.
5. Preservar os 12 cenários golden e todas as travas anteriores; não expandir cones/relíquias/outros personagens fora do Lote 03.
6. Adicionar `scripts/lote03-tests.mjs` integrado ao `scripts/verify-1to1.mjs`, regenerar catálogo/manifesto/PWA e provar saída verde de `build-catalog.mjs --check`, `verify-1to1.mjs` e `level0-tests.mjs`.
7. Abrir o relatório final com `0. DADOS FALTANTES PARA CONFERÊNCIA DO USUÁRIO`.
```
