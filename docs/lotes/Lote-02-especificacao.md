# 0. DADOS FALTANTES PARA CONFERÊNCIA DO USUÁRIO

> **Saneamento v33 · 21/12/2026** — A [conferência da Seção 0](SECAO-0-VERIFICACAO.md) prevalece sobre hipóteses anteriores. Cabe ao revisor conferir as fontes. As especificações dos três lotes continuam em revisão e não autorizam promoção automática.

Auditoria profunda do **Lote 02** (`1511`, `1402`, `1405`, `1015`, `1302`) com base no arquivo local `Lote-02.md` (`Mar-7th/StarRailRes` PT @ `03907e798b46f9eb109a1f882055cdf49ce3d374`) e conferência externa ao vivo no **Prydwen**.

Nenhuma lacuna abaixo recebeu valor presumido para liberar cálculo.

| Personagem / Item | Origem | Lacuna / Divergência registrada | Situação e encaminhamento |
|---|---|---|---|
| **[1511] Aeon ★ Aha** | `character_skills.json` (`151129`) e `character_ranks.json` (`151102`) | `151129` (*Faces da Euforia ★ Saído do Nada*) não tem nó direto em `level_up_skills` e traz 2 linhas; além disso, o texto de **E2 (`151102`)** vaza o marcador bruto `#{series_ref_skill_desc:UIText_SeriesSkillDescFormat,151129,2}`. | **Resolvido mecanicamente via Prydwen + token:** o próprio marcador `151129,2` comprova que a **Linha 1 = E0–E1** (`+12% Chance de CRIT`, `30% Ignorar DEF`) e a **Linha 2 = E2+** (`+20% Chance de CRIT`, `60% Ignorar DEF`). **Ação de código:** tratar `#{series_ref_skill_desc:...}` no sanitizador/renderizador PT-BR para não vazar markup cru na UI do Elenco/Bancada e manter `151129` vinculado ao gate E0–E1 vs E2+. |
| **[1511] Aeon ★ Aha** | Passiva Global (Prydwen) | Prydwen registra uma **Passiva Global** que acelera permanentemente o Instante Aha mesmo fora de combate; esse texto não consta nas habilidades exportadas no `Lote-02.md`. | Não altera o índice estático; registrar em `dynamic` e sinalizar para eventual conferência in-game se o `StarRailRes` passar a expor passivas globais. |
| **[1511] Aeon ★ Aha** | Fórmula de **Dano de Euforia** (`Elation DMG`) | Confirmado no Prydwen que `Elation DMG` escala por **Nível, Atributo de Euforia e Pontos de Piada (`Punchline`)**, **NÃO** escala por ATQ/PV e **NÃO é afetado por Bônus de Dano% (`DMG Boost`)**. O motor atual do `honkai-deck` ainda não tem a equação de Dano de Euforia implementada. | **Política fail-closed aplicada:** todas as **45 tags** e os **buffs de suporte** (`+40%/44% Dano CRIT`, `+20%/22% Euforia`, E1 `+15% Galhofa` restrito a alvos da Euforia) ficam auditados; o **cálculo de dano pessoal como Carry (`1511`) permanece `partial` (bloqueado no índice padrão de ATQ/DMG%)** até a implementação da fórmula dedicada de Dano de Euforia. |
| **[1015] Archer** | `character_skills.json` (`101502`) | A descrição PT-BR de *Caladbolg II* não informa explicitamente que **cada uso da Perícia consome 2 Pontos de Perícia**. | Confirmado ao vivo no Prydwen (*"Each use of his Skill will cost 2 Skill Points instead of 1"*). Registrado no motor de SP e nos avisos `conflict`/`dynamic` sem inventar texto no catálogo oficial. |
| **[1402] Aglaea, [1405] Anaxa, [1302] Argenti** | `StarRailRes` `03907e7` | Nenhuma lacuna de texto, nome ou parâmetro `#n`. | 100% completos na fonte pinada. |
| **Estruturais esperados (5 personagens)** | `character_skills.json`, `character_skill_trees.json` | 5 `MazeNormal` sem `type_text`, 28 nós de vínculo sem `name`/`desc` (incluindo `1511420`, `1402301`, `1402302`) e 50 nós de propriedade sem `desc`. | Esperado da estrutura do `StarRailRes`; já isolado em `missing-report.json`. |
| **Cones vinculados (`23065`, `23036`, `23041`, `23046`, `23018`)** | `data/cone_rules.json` | 44–45 tags `unreviewed` em cada cone assinatura (`23036` e `23041` em `phase3_partial`; `23065`, `23046` e `23018` em `catalog_only`). | Mantidos para a etapa dedicada de Cones (os textos S1–S5 não são exportados no `Lote-02.md`). |

---

# 1. Conferência Externa ao Vivo (Prydwen)

Todas as 5 fichas abaixo foram consultadas ao vivo antes da redação desta especificação:

| Personagem | URL conferida no Prydwen | Principais validações mecânicas |
|---|---|---|
| **[1511] Aeon ★ Aha** | `https://www.prydwen.gg/star-rail/characters/aha` | `Elation DMG` ignora totalmente efeitos de `DMG Boost` (`Bônus de Dano%`) e escala com Nível, Atributo de Euforia e `Punchline`; Perícia dispara `Follow-Up ATK`; `151129` tem 2 patamares (`E0–E1` vs `E2+`); `Merrymake` (`galhofa` no E1) é multiplicador final exclusivo para Dano de Euforia (`1,15×`); Passiva Global acelera o Instante Aha. |
| **[1402] Aglaea** | `https://www.prydwen.gg/star-rail/characters/aglaea` | Herdeira de Chrysos (*Romance*); Memoespírito Confeccionadora; Perícia dá 100% Avanço próprio ao invocar (e só restaura 20 Energia); Suprema custa 350 Energia e dá 100% Avanço próprio; E2 acumula até 3× `14%` Ignorar DEF até outro aliado usar habilidade; E6 dá `+20% PEN de RES a Raio` + `+10%/30%/60%` Dano no Ataque Conjunto acima de `160/240/320` VEL (dela ou da Confeccionadora). |
| **[1405] Anaxa** | `https://www.prydwen.gg/star-rail/characters/anaxa` | Herdeiro de Chrysos; Perícia extra do Talento conta como **Perícia** (NÃO Ataque Extra); *Sublimação* implanta todas as 7 Fraquezas e impede inimigos sem RES a Controle de agir; habilita 100% de uptime do set Quântico (*Gênio das Estrelas Brilhantes*); E6 ativa ambos os ramos de *Hiato Imperativo* + `1,30×` Dano original. |
| **[1015] Archer** | `https://www.prydwen.gg/star-rail/characters/archer` | Cada uso de *Caladbolg II* custa **2 SP** (até 5 usos dentro da mesma rodada sem encerrar turno nem gastar duração de buffs); teto de SP `+2` soma com Sparkle; Ataque Extra do Talento restaura `+1 SP` e `+5 Energia`; `220` Energia Máxima; E2 reduz `20%` RES Quântico + implanta Fraqueza Quântica; E4 `+150%` só na Suprema; E6 `+1` acúmulo na Perícia + `20%` Ignorar DEF só na Perícia. |
| **[1302] Argenti** | `https://www.prydwen.gg/star-rail/characters/argenti` | Suprema de 2 patamares (`90` vs `180` Energia, incluindo estilo bateria de Suprema 90 para A Herta); *Apoteose* até `10` acúmulos (`12` em E4); E1 `+4% Dano CRIT`/acúmulo; E2 `+40% ATQ` apenas com `>= 3` inimigos ao usar Suprema; E6 `30%` Ignorar DEF apenas na Suprema. |

---

# 2. Escopo, Base e Regras de Execução (Antigravity / Codex)

- **Repositório:** `xceella/honkai-deck`
- **Branch de execução:** aplicar sobre a branch de trabalho da rodada (após o Lote 01, ou branch `feat/lote-02-characters`). NÃO alterar `main` (`dbbb211`), NÃO abrir PR e NÃO fazer merge sem autorização.
- **Extensão pontual de schema (`js/mechanics-schema.js`):** adicionar `"elation"` ao domínio permitido de `primaryScaling` (caso ainda não conste) para classificar `[1511]` Aeon ★ Aha e os demais personagens da Euforia sem distorcer `primaryScaling` para `"atk"`.
- **Resolução de template no sanitizador (`scripts/build-catalog.mjs` / `js/kit-resolver.js`):** tratar o marcador `#{series_ref_skill_desc:UIText_SeriesSkillDescFormat,<skillId>,<linha>}` em `character_ranks.json` (`151102`) substituindo pelo texto da linha correspondente de `character_skills.json` (com teste de 0 vazamento de `#{...}` na UI!).
- **Meta de cobertura:**
  - Promover **`1402` Aglaea**, **`1405` Anaxa**, **`1015` Archer** e **`1302` Argenti** para `auditStatus: "audited_full_e0_e6"` com **0 tags `unreviewed`** entre as 45 tags.
  - Promover **`1511` Aeon ★ Aha** com **0 tags `unreviewed`** (todas as 45 tags auditadas) e suporte auditado E0–E6, mantendo o **cálculo de dano pessoal como Carry em `partial` (`auditStatus: "audited_support_elation_pending"` ou `phase3_partial` com nota explícita de `elation_formula_pending`)** pela política *fail-closed* até a fórmula dedicada de Dano de Euforia ser implementada.

---

# 3. Auditoria Profunda dos 5 Personagens

## 3.1. `[1511]` Aeon ★ Aha (A Euforia · Quântico · 5★ · Energia 0)

- **Status:** `catalog_only` → tags `45/45` auditadas + suporte E0–E6 auditado + dano pessoal Carry `partial` (*fail-closed* aguardando fórmula de Dano de Euforia)
- **Assinatura:** `[23065]` *Sobre o Primeiro Eco de "Aha"* (`catalog_only`, reservado para etapa de Cones)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos críticos):** `selfHpDrain: false` (*Dívida de Euforia* lê perda de PV do **inimigo**, não dreno próprio); `providesShield: false` e `providesMainHeal: false` (*Um Carnaval de Fantasia* **reage** a receber Cura ou Escudo de aliado para gerar `+1 Imaginouro`); `heavySpConsumer: false` (Perícia marca o Emanador permanentemente e o Ataque Extra devolve `+1 SP` via `1511101`, tornando-o **SP-positivo**); `extraTurn: false` e `actionAdvance100: false` (o turno extra da Técnica e o avanço da Suprema/E6 aplicam-se à entidade **Instante Aha** na barra de ação, não ao próprio personagem ou aliados); `buffsDamage: false` (Dano de Euforia nem sequer usa Bônus de Dano%; E1 é multiplicador final *Galhofa* específico de Euforia); `pathRequirement: false` (qualquer aliado pode ser o Emanador da Euforia, embora beneficie fortemente aliados da Euforia via Ascensão do Caminho).
  - **Confirmados (via Prydwen):** `energyModel: "zero_counter"` (`8` pontos de Imaginouro, transborda até `10`), `primaryScaling: "elation"`, `elation: true`, `followUp: true` (Perícia desfere Ataque Extra em área imediatamente), `buffsCrit: true` (`+40%/44% Dano CRIT` para equipe), `spGenerator: true`, `hasConditionalBranch: true` (limiar de VEL `125/150` em *Uma Caixa de Tudo* + reação a Cura/Escudo + Ascensão da Euforia).

### Classificação completa das 45 tags (`1511`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "zero_counter"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"` *(Instante Aha é mecânica global do Caminho da Euforia, não invocação de Sunday E1)*, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "elation"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: true` *(+40%/44% Dano CRIT para todos os aliados)*, `buffsDamage: false` *(E1 é Galhofa exclusivo de Euforia)*, `buffsEffectHitRate: false`, `hasConditionalBranch: true` |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia/Ataque Extra, Suprema, Perícia da Euforia (`basic`, `followUp`, `ultimate`, `elationSkill`), `followUp: true`, `counterAttack: false`, `elation: true`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: false` *(possui limiar 125/150 VEL, mas não auto-buffa VEL; avanço inicial de 30% fica em `dynamic`)*, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: false`, `spGenerator: true`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1511`)

- **`js/action-contract.js`:** ações elegíveis = `basic`, `followUp` (disparado pela Perícia), `ultimate`, `elationSkill` (*Lua Cheia Com Aha*). Bloquear índice padrão de ATQ/DMG% para dano pessoal (`elation_formula_pending`) até a equação de Dano de Euforia existir.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **Como suporte de equipe (E0–E6):**
    - Talento (`151104`): **`+40%` (E0–E4, Nv. 10) / `+44%` (E5–E6, Nv. 12) Dano CRIT** para todos os aliados (quando Piada chega a 40).
    - Perícia (`151102`): **`+20%` (E0–E4, Nv. 10) / `+22%` (E5–E6, Nv. 12) Atributo de Euforia** para o Emanador da Euforia (registrado na ficha/detalhes de Euforia; não afeta dano comum de ATQ/PV).
    - **E1 (`151101`):** **`+15% Galhofa` (`1,15×` multiplicador final)** para **Dano de Euforia de todos os aliados** — aplicar **SOMENTE** se o Carry/ação causar Dano de Euforia (`elation: true`); delta `0` em dano normal!
  - **Bônus pessoais (para quando a fórmula de Euforia entrar / exibidos na ficha):**
    - `151129` (*Faces da Euforia*): **`+12% Chance de CRIT` e `30% Ignorar DEF`** em **E0–E1** (Linha 1) → sobe para **`+20% Chance de CRIT` e `60% Ignorar DEF`** em **E2–E6** (Linha 2).
    - *Uma Caixa de Tudo* (`1511103`): `+120%` (`VEL >= 125`) / `+150%` (`VEL >= 150`) Atributo de Euforia.
    - E4 (`151104`): `+25%` no multiplicador de Dano Verdadeiro da Perícia da Euforia (`20% → 25%`) + `100%` *Mandou Bem* dos aliados.
    - E6 (`151106`): piso de `20%` PV máx em *Dívida de Euforia* + Avanço 100% e `+100 Piadas` no Instante Aha na 1ª Suprema (`dynamic`).
- **`js/synergy-rules.js`:**
  - `conflict`: **Energia × Energia Zero** (baterias de Energia como Huohuo/Sunday/Tingyun desperdiçadas em Aeon ★ Aha).
  - `conflict` / alerta: quando Aeon ★ Aha for o Carry, avisar que **Bônus de Dano% (`DMG Boost`) NÃO afeta Dano de Euforia**.
  - `synergy`: quando houver outros aliados com `elation: true`, destacar **Ascensão do Caminho da Euforia** (ativa Rastros Inatos dos aliados da Euforia + *Êxtase* devolve `10%` ao fim do Instante Aha) e **E1 `+15% Galhofa`**.
  - `dynamic`: alertar se o time não tiver Cura/Escudo (perde `+1 Imaginouro` por Suprema de *Um Carnaval de Fantasia*); checar limiares de **125 / 150 VEL** (*Uma Caixa de Tudo*); registrar SP-positivo (`+1 SP` no Ataque Extra da Perícia), *Dívida de Euforia*, Perícia da Euforia (`20%` Dano Verdadeiro acumulado, `25%` no E4) e Passiva Global de aceleração do Instante Aha.

---

## 3.2. `[1402]` Aglaea (A Recordação · Raio · 5★ · Energia 350 · Herdeira de Chrysos)

- **Status:** `phase3_partial` (E0) → `audited_full_e0_e6`
- **Assinatura:** `[23036]` *Tempo Tecido em Ouro* (`phase3_partial`)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos críticos):** `providesMainHeal: false` e `providesSecondaryHeal: false` (Perícia restaura PV **apenas da própria Confeccionadora**); `deploysZoneOrField: false`; `frequentDebuffer: false` (*Costura Vinculante* é marca em único alvo); `heavySpConsumer: false` e `spGenerator: false` (Ataque Conjunto não gasta nem recupera SP → neutra); `buffsAtk: false`, `buffsCrit: false`, `buffsDamage: false` (conversão de ATQ e bônus de E6 são pessoais + Confeccionadora).
  - **Confirmados (via Prydwen):** `chrysosHeir: true`, `summonKind: "memosprite"`, `actionAdvance100: true` (Perícia ao invocar e Suprema dão 100% Avanço próprio), `selfSpeed: true` (Postura Suprema ganha `15%/16% VEL` por acúmulo da Confeccionadora), `hasConditionalBranch: true` (limiares de VEL `160/240/320` no E6 + estado Postura Suprema).

### Classificação completa das 45 tags (`1402`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "memosprite"`, `grantsSummonToAlly: false`, `buffsSummon: true` *(compartilha ATQ de *A Ruína do Míope*, E2 Ignorar DEF e E6 PEN de RES com a Confeccionadora)* |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "atk"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: false`, `buffsDamage: false`, `buffsEffectHitRate: false`, `hasConditionalBranch: true` |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Básico Aprimorado / Ataque Conjunto, Perícia do Memoespírito (`basic`, `enhancedBasic`, `jointAttack`, `memospriteSkill`; Perícia e Suprema sem dano direto), `followUp: false`, `counterAttack: false`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: true`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: true`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: true`, `frequentDebuffer: false`, `heavySpConsumer: false`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1402`)

- **`js/action-contract.js`:** ações ofensivas elegíveis = `basic`, `enhancedBasic` / `jointAttack` (*Talho de Mil Beijos* em Postura Suprema) e `memospriteSkill` (*Armadilha de Espinhos*). Bloquear `skill`, `ultimate` e `followUp` como ações de dano.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **Cálculo de VEL e ATQ em Postura Suprema (sem realimentação `preConv`):**
    - Teto de acúmulos de VEL da Confeccionadora = **`6`** (`E0–E3`) / **`7`** (`E4–E6`).
    - VEL por acúmulo da Confeccionadora = **`+55`** (`E0–E2`, Nv. 6) / **`+57,2`** (`E3–E6`, Nv. 7).
    - VEL da Confeccionadora = `0,35 × VEL_base_aglaea + acúmulos × (55 ou 57,2)`.
    - Bônus de VEL de Aglaea em Postura Suprema = `acúmulos × (15% em E0–E4 ou 16% em E5–E6)` sobre a VEL base de Aglaea.
    - Rastro *A Ruína do Míope* (`1402101`): adiciona **`7,20 × VEL_combate(Aglaea) + 3,60 × VEL_combate(Confeccionadora)`** ao ATQ de Aglaea e da Confeccionadora (conversão pós-`preConv` sem ciclo).
  - **E1 (`140201`):** **`+15% Vulnerabilidade`** em alvos com *Costura Vinculante* (entra no índice!) + `+20 Energia` por ataque dela ou da Confeccionadora (em `dynamic`).
  - **E2 (`140202`):** **`14%` Ignorar DEF por acúmulo** (até `3` acúmulos = `42%`) para Aglaea e Confeccionadora. Modelar com cenário explícito de acúmulos (`1` padrão conservador = `14%`, com estado configurável `1/2/3` até `42%` — nunca assumir `42%` silenciosamente!).
  - **E3 (`140203`):** Talento da Confeccionadora Nv. 7 (`+57,2 VEL`/acúmulo → aumenta VEL e ATQ de *A Ruína do Míope*), Básico Nv. 7 (`220%+220%` no Ataque Conjunto).
  - **E4 (`140204`):** teto de acúmulos de VEL sobe de `6` para **`7`** (eleva VEL de Aglaea, VEL da Confeccionadora e o ATQ de *A Ruína do Míope*).
  - **E5 (`140205`):** Suprema Nv. 12 (`+16% VEL`/acúmulo → eleva VEL de Aglaea e o ATQ de *A Ruína do Míope*), Talento Nv. 12 (`33,6%` Dano Adicional), Perícia do Memoespírito Nv. 7 (`121%`/`72,6%`).
  - **E6 (`140206`):** **`+20% PEN de RES a Raio`** em Postura Suprema (para Aglaea e Confeccionadora) + **`+10%` (`>160`) / `+30%` (`>240`) / `+60%` (`>320`) Bônus de Dano** no **Ataque Conjunto** avaliado dinamicamente pela `max(VEL_Aglaea, VEL_Confeccionadora)` em combate (não vaza para `basic` comum nem `memospriteSkill` isolada!).
  - **Separação `normalized_100` vs `action_estimate`:** `Talho de Mil Beijos` (`200%/220%` Aglaea + `200%/220%` Confeccionadora + `30%/33,6%` Dano Adicional de *Costura Vinculante*) fica em `action_estimate` separado de `normalized_100`.
- **`js/synergy-rules.js`:**
  - `synergy`: **350 Energia Máxima + Memoespírito** — destaca sinergia de topo com **Sunday** (avança ambas + `70` Energia + buff de invocação), **Huohuo** (`70` Energia), **Desbravadora da Recordação (`8008`)** (escala Dano Verdadeiro com `350` Energia) e **Cyrene** (Herdeira de Chrysos).
  - `dynamic`: alerta educativo em **E0** caso o time não tenha nenhum aliado com `grantsAllyEnergy: true` (*"Suprema de 350 Energia tem alto risco de queda da Postura Suprema sem bateria de Energia ou E1"*); Avanço 100% na Perícia/Suprema consome 1 turno de buffs externos; Perícia gera apenas `20` Energia; Ataque Conjunto não gera SP; Confeccionadora não recebe bônus exclusivo de portador de alguns ornamentos (como Arena Rutilante).

---

## 3.3. `[1405]` Anaxa (A Erudição · Vento · 5★ · Energia 140 · Herdeiro de Chrysos)

- **Status:** `phase3_partial` (E0) → `audited_full_e0_e6`
- **Assinatura:** `[23041]` *A Vida Forjada em Chamas* (`phase3_partial`)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `wantsToBeHit: false`, `deploysZoneOrField: false`, `buffsHp: false`, `heavySpConsumer: false` (a Perícia adicional do Talento é gratuita e o Básico gera `+10` Energia extra), `spGenerator: false`, `buffsCrit: false` (`+140% Dano CRIT` de *Hiato Imperativo* é pessoal), `buffsAtk: false` (E4 `+30%/60% ATQ` é pessoal).
  - **Confirmados (via Prydwen):** `chrysosHeir: true`, `followUp: false` (a 2ª Perícia do Talento é **Perícia**, NÃO Ataque Extra!), `frequentDebuffer: true` (implante constante de 7 Fraquezas + *Revelação da Essência* + *Sublimação* + E1 DEF + E2 RES), `buffsDamage: true` (`+50% Dano` para toda a equipe com `>= 2` Erudição ou E6), `delaysOrFreezesEnemy: true` (*Sublimação* impede ação de alvos sem RES a Controle), `pathRequirement` (ramo 1 vs `>= 2` Erudição).

### Classificação completa das 45 tags (`1405`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "atk"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: false`, `buffsDamage: true` *(+50% Dano para equipe com >=2 Erudição ou E6)*, `buffsEffectHitRate: false`, `hasConditionalBranch: true` *(ramo 1 vs >=2 Erudição + nº de inimigos na Perícia + nº de Fraquezas em *Transmutação*)* |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia, Suprema (`basic`, `skill`, `ultimate`; sem Ataque Extra), `followUp: false`, `counterAttack: false`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: false`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: true` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement` = Erudição (`1` vs `>= 2`, preservando formato do schema; liberado em E6), `chrysosHeir: true`, `frequentDebuffer: true`, `heavySpConsumer: false`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1405`)

- **`js/action-contract.js`:** ações elegíveis = `basic`, `skill`, `ultimate`. Bloquear `followUp` (a Perícia adicional do Talento é `skill`, não Ataque Extra!).
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **Rastro *Hiato Imperativo* (`1405102`):**
    - Em **E0–E5** com `1` Erudição: **`+140% Dano CRIT`** pessoal para Anaxa (`0%` Dano para aliados).
    - Em **E0–E5** com `>= 2` Erudição: **`+50% Bônus de Dano`** para **todos os aliados** (incluindo Anaxa; `0%` Dano CRIT pessoal).
    - Em **E6 (`140506`)**: ativa **AMBOS** (`+140% Dano CRIT` pessoal + `+50% Bônus de Dano` para todos os aliados) independentemente da equipe!
  - **E0 (pessoal):**
    - Talento (`140504`, *Revelação da Essência* ativa): **`+30%` (E0–E4, Nv. 10) / `+32,4%` (E5–E6, Nv. 12) Bônus de Dano** pessoal.
    - Perícia (`140502`, exclusivo da ação `skill`): **`+20% Bônus de Dano` por inimigo em campo** (escopo de alvos da Bancada: `1` alvo = `+20%`, `3` alvos = `+60%`, `5` alvos = `+100%`; não vaza para `basic` nem `ultimate`!).
    - Rastro *Transmutação da Essência* (`1405103`): **`4%` Ignorar DEF por Tipo de Fraqueza diferente (até `7` = `28%` Ignorar DEF)** — usar `7` Fraquezas (`28%`) com *Sublimação* ativa (ou configurável `5–7`, mínimo `20%` com *Revelação da Essência*).
  - **E1 (`140501`):** **`-16% Redução de DEF`** em inimigos atingidos pela Perícia (beneficia toda a equipe!) + `+1 SP` na 1ª Perícia (`dynamic`).
  - **E2 (`140502`):** **`-20% Redução de RES a Todos os Tipos`** em inimigos que entram em campo (beneficia toda a equipe!).
  - **E3 (`140503`):** Suprema Nv. 12 (`176%`) e Básico Nv. 7 (`110%`).
  - **E4 (`140504`):** **`+30% ATQ` por acúmulo, até `2` acúmulos (`+60% ATQ`)** ao usar Perícia (pessoal).
  - **E5 (`140505`):** Talento Nv. 12 (`+32,4%` Dano em *Revelação da Essência*) e Perícia Nv. 12 (`77% × 5`).
  - **E6 (`140506`):** **`1,30×` multiplicador final independente** no Dano de Anaxa (mesma camada de *O Abismo* da Acheron) + libera ambos os ramos de *Hiato Imperativo*.
- **`js/synergy-rules.js`:**
  - `synergy`: informa o ramo exato de *Hiato Imperativo* (`1 Erudição → +140% Dano CRIT Hypercarry`; `>=2 Erudição → +50% Dano de equipe`; `E6 → ambos ativos + 1,30×`).
  - `synergy`: destaca parcerias com **A Herta (`1401`)**, **Acheron (`1308`)** (`frequentDebuffer: true`), **A Dália (`1321`)** (implante de Fraqueza dispara `+30% VEL` de *Dar Lugar ao Novo*), **Cyrene (`1415`)** (Herdeiro de Chrysos) e set **Gênio das Estrelas Brilhantes (`108`)** (Fraqueza Quântica garantida).
  - `dynamic`: 2ª Perícia gratuita contra *Revelação da Essência* (conta como Perícia, não Ataque Extra), controle de *Sublimação* (impede ação de inimigos sem RES a Controle), `+10` Energia extra no Básico e `+30` no início do turno sem *Revelação*, e `+1 SP` na 1ª Perícia em E1.

---

## 3.4. `[1015]` Archer (A Caça · Quântico · 5★ · Energia 220)

- **Status:** `catalog_only` → `audited_full_e0_e6`
- **Assinatura:** `[23046]` *O Inferno Onde os Ideais Ardem* (`catalog_only`, reservado para etapa de Cones)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `deploysZoneOrField: false`, `spGenerator: false` (apesar do Ataque Extra devolver `+1 SP`, ele consome **2 SP por Perícia** até 5× na mesma rodada — é o maior consumidor de SP do jogo!), `buffsAtk: false`, `buffsCrit: false` (`+120% Dano CRIT` de *Guardião* é pessoal), `buffsDamage: false` (Perícia e E4 são pessoais), `frequentDebuffer: false` (E2 implanta Fraqueza Quântica apenas na Suprema).
  - **Confirmados (via Prydwen):** `heavySpConsumer: true` (**2 SP por Perícia**), `followUp: true` (Talento *Olho da Mente*), `extraTurn: false` (*Conexão de Circuito* mantém a mesma rodada aberta sem gastar duração de buffs externos), `prefersSlowBuild: false` (VEL base `105` → com Poetisa 4p fica em `96,6`, não atinge o teto `< 95` de `+32%`).

### Classificação completa das 45 tags (`1015`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "atk"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: false`, `buffsDamage: false`, `buffsEffectHitRate: false`, `hasConditionalBranch: true` *(acúmulos 0–2/3 de *Conexão de Circuito* + condição `>= 4 SP` em *Guardião*)* |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia, Suprema, Ataque Extra (`basic`, `skill`, `ultimate`, `followUp`), `followUp: true`, `counterAttack: false`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: false`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: true`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1015`)

- **`js/action-contract.js`:** ações elegíveis = `basic`, `skill`, `ultimate`, `followUp`.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **E0 (pessoal):**
    - Rastro *Guardião* (`1015103`): **`+120% Dano CRIT`** pessoal (ativo quando aliados ganham SP com `>= 4 SP`).
    - Perícia (`101502`, exclusivo da ação `skill`): **`+100%` (E0–E2, Nv. 10) / `+108%` (E3–E6, Nv. 12) Bônus de Dano de Perícia por acúmulo**, até **`2` acúmulos** (`+200%` em E0–E2 / `+216%` em E3–E5) ou **`3` acúmulos** em **E6** (`+324%`) — **jamais vaza para `basic`, `ultimate` ou `followUp`!**
  - **E1 (`101501`):** recupera `+2 SP` após usar Perícia 3× na mesma rodada (rotacional → `dynamic`).
  - **E2 (`101502`):** **`-20% Redução de RES a Quântico`** (camada Redução de RES para dano Quântico!) + implante de Fraqueza Quântica por 2 rodadas ao usar Suprema.
  - **E3 (`101503`):** Perícia Nv. 12 (`396%` ATQ e `+108%` Dano/acúmulo → `+216%` em 2 acúmulos) e Básico Nv. 7 (`110%`).
  - **E4 (`101504`):** **`+150% Bônus de Dano de Perícia Suprema`** — **exclusivo da ação `ultimate`!** (Delta `0` em `skill`, `basic` e `followUp`.)
  - **E5 (`101505`):** Suprema Nv. 12 (`1080%`) e Talento Nv. 12 (`220%`).
  - **E6 (`101506`):** teto de acúmulos da Perícia sobe de `2` → **`3`** (`+324%` Dano de Perícia) + **`20%` Ignorar DEF exclusivo da ação `skill`** (não vaza para `ultimate`/`followUp`/`basic`!) + `+1 SP` no início da rodada (`dynamic`).
- **`js/synergy-rules.js`:**
  - `conflict`: **Gargalo de SP crítico** — alerta reforçado quando não há nenhum `spGenerator: true` no time, citando explicitamente que cada Perícia de Archer consome **2 SP** e *Guardião* exige `>= 4 SP`.
  - `synergy`: destaca **Sparkle (`1306`)** (soma os tetos de SP `+2` + gera SP para encadear Perícias e manter *Guardião*), **Energia Máxima `220`** (maximiza **Vida Cósmica `328`** e **RMC `8008`**) e **Gênio das Estrelas Brilhantes (`108`)** (especialmente em E2 com implante de Quântico).
  - `dynamic`: Perícia custa **2 SP** e mantém a rodada aberta sem consumir duração de buffs externos (até 5 disparos); teto de SP `+2` (*Taumaturgia de Projeção*); Ataque Extra do Talento devolve `+1 SP` e `+5 Energia`; E1 `+2 SP` no 3º disparo; E6 `+1 SP` no início do turno.

---

## 3.5. `[1302]` Argenti (A Erudição · Físico · 5★ · Energia 180)

- **Status:** `catalog_only` → `audited_full_e0_e6`
- **Assinatura:** `[23018]` *Um Instante Eternamente Adorado* (`catalog_only`, reservado para etapa de Cones)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `buffsCrit: false`, `buffsAtk: false`, `buffsDamage: false` (todos são buffs estritamente pessoais); `buffsHp: false` (*Coragem* apenas testa inimigo com `<= 50% PV`); `deploysZoneOrField: false`; `fieldTicksOnOwnTurn: false`; `pathRequirement: false`.
  - **Confirmados (via Prydwen):** `energyModel: "standard"` (`180` Energia Máxima com 2 patamares de Suprema: `90` e `180`), `primaryScaling: "atk"`, `heavySpConsumer: true` (usa Perícia todo turno para recarregar Energia), `hasConditionalBranch: true` (Suprema 90 vs 180, E2 `>= 3` inimigos, *Coragem* `<= 50% PV`).

### Classificação completa das 45 tags (`1302`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "atk"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: false`, `buffsDamage: false`, `buffsEffectHitRate: false`, `hasConditionalBranch: true` |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia, Suprema 90, Suprema 180 (`basic`, `skill`, `ultimate`, `ultimate180`), `followUp: false`, `counterAttack: false`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: false`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: true`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1302`)

- **`js/action-contract.js`:** ações elegíveis = `basic`, `skill`, `ultimate` (90 Energia) e `ultimate180` (180 Energia). Bloquear `followUp`.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **Talento *Objeto Sublime* (`130204`) + E1 + E3 + E4 (teto de *Apoteose*):**
    - Teto de acúmulos = **`10`** (`E0–E3`) / **`12`** (`E4–E6`).
    - **Chance de CRIT pessoal:** `10 × 2,5% = +25%` (`E0–E2`) → `10 × 2,8% = +28%` (`E3`) → **`12 × 2,8% = +33,6%`** (`E4–E6`).
    - **E1 (`130201`) Dano CRIT pessoal:** `10 × 4% = +40%` (`E1–E3`) → **`12 × 4% = +48%`** (`E4–E6`).
  - **Rastro *Coragem* (`1302103`):** **`+15% Bônus de Dano`** apenas quando o inimigo está em `<= 50% PV` (cenário opcional/condicional desligado por padrão no índice cheio de vida ou com toggle explícito — nunca somar silenciosamente sem indicar a condição `<= 50% PV`!).
  - **E2 (`130202`):** **`+40% ATQ`** por 1 rodada ao usar Suprema **somente quando `targets >= 3`** (escopo de alvos da Bancada; delta `0` contra 1 ou 2 alvos!).
  - **E3 (`130203`):** Talento Nv. 12 (`2,8%` CRIT/acúmulo) e Perícia Nv. 12 (`132%`).
  - **E4 (`130204`):** teto de *Apoteose* `10 → 12` (+2 acúmulos no início em `dynamic`).
  - **E5 (`130205`):** Suprema Nv. 12 (`172,8%` em 90 Energia; `302,4%` + 6×`102,6%` em 180 Energia) e Básico Nv. 7 (`110%`).
  - **E6 (`130206`):** **`30%` Ignorar DEF exclusivo da Perícia Suprema** (`ultimate` e `ultimate180`; delta `0` em `basic` e `skill`!).
  - **Separação `normalized_100` vs `action_estimate`:** os 6 ricochetes aleatórios da Suprema 180 (`95%/102,6%`) ficam fora do `normalized_100` e só entram em `action_estimate` com escopo de alvos explícito.
- **`js/synergy-rules.js`:**
  - `synergy`: **Energia Máxima `180`** — alta sinergia com baterias de Energia (**Sunday**, **Huohuo**, **Tingyun**) e **Desbravadora da Recordação (`8008`)**; com **A Herta (`1401`)**, destaca o papel alternativo de bateria de Suprema 90 + 2ª Erudição.
  - `dynamic`: Suprema em 2 patamares (`90` vs `180` Energia), regeneração de `+3` Energia por inimigo atingido e `+2` por inimigo que entra, 6 ricochetes aleatórios na Suprema 180, condição `<= 50% PV` em *Coragem* (`+15% Dano`) e condição `>= 3` inimigos no E2 (`+40% ATQ`).

---

# 4. Testes Obrigatórios do Lote 2 (`scripts/lote02-tests.mjs`)

1. **Integridade de schema, markup e zero `unreviewed`:**
   - `1511`, `1402`, `1405`, `1015` e `1302` com **0 tags `unreviewed`** entre as 45 tags em `data/missing-report.json`.
   - Zero ocorrência de `#{series_ref_skill_desc:...}` na saída resolvida de `151102` (E2 de Aeon ★ Aha).
2. **`[1511]` Aeon ★ Aha:**
   - Como suporte: Talento entrega `+40%` (E0–E4) / `+44%` (E5+) Dano CRIT para equipe; E1 `+15% Galhofa` aplica `1,15×` **somente** em Carry/ação com `elation: true` (delta `0` em Carry de ATQ/PV comum!).
   - Como Carry: cálculo de dano padrão bloqueado como `partial` (`elation_formula_pending`), sem aplicar `Bônus de Dano%` em Dano de Euforia.
   - `1511` + bateria de Energia dispara `conflict` de Energia Zero; `1511` sem Cura/Escudo dispara nota `dynamic` de *Um Carnaval de Fantasia*.
3. **`[1402]` Aglaea:**
   - `skill`, `ultimate` e `followUp` bloqueados como ações de dano; `jointAttack` e `memospriteSkill` liberados.
   - E1 (`+15% Vuln`), E2 (`14%` Ignorar DEF/acúmulo até `42%`), E3 (`+57,2 VEL`/acúmulo elevando ATQ de *A Ruína do Míope*), E4 (`7` acúmulos elevando VEL e ATQ), E5 (`+16% VEL`/acúmulo elevando ATQ) e E6 (`+20% PEN de RES a Raio` + `+10%/30%/60%` no Ataque Conjunto conforme VEL) produzem deltas reais e monotônicos.
   - `1402` sem aliado `providesMainHeal` não dispara falso positivo de cura própria; em E0 sem bateria de Energia dispara alerta educativo de `350` Energia.
4. **`[1405]` Anaxa:**
   - `followUp` bloqueado para `1405`.
   - Com 1 Erudição (E0–E5): `+140% Dano CRIT` pessoal e `0%` Dano para aliados; com 2 Erudição (E0–E5): `+50% Dano` para equipe e `0%` Dano CRIT pessoal; em **E6**: ambos ativos simultaneamente + `1,30×` multiplicador final independente.
   - E1 (`-16% DEF` equipe), E2 (`-20% RES` equipe), E4 (`+60% ATQ` pessoal) e E5 (`+32,4%` Dano em *Revelação*) produzem deltas reais; `+20%/inimigo` da Perícia escala com nº de alvos e **não** vaza para Básico/Suprema.
5. **`[1015]` Archer:**
   - `followUp` liberado; `+120% Dano CRIT` (*Guardião*) ativo no cenário `>= 4 SP`.
   - Bônus de acúmulos da Perícia (`+200%` E0–E2, `+216%` E3–E5, `+324%` E6) e E6 `20%` Ignorar DEF aplicam-se **SOMENTE** em `skill` (delta `0` em `ultimate`, `followUp`, `basic`).
   - E4 `+150%` aplica-se **SOMENTE** em `ultimate` (delta `0` em `skill`, `followUp`, `basic`).
   - E2 `-20% RES Quântico` aplica em todas as ações Quânticas; sem `spGenerator: true`, dispara `conflict` de gargalo de SP citando custo de **2 SP/Perícia**.
6. **`[1302]` Argenti:**
   - `followUp` bloqueado; *Apoteose* sobe exatamente `+25% CRIT` (E0–E2) → `+28%` (E3) → `+33,6%` (E4–E6); E1 soma `+40% Dano CRIT` (E1–E3) → `+48%` (E4–E6).
   - E2 `+40% ATQ` ativa **somente** com `targets >= 3` (delta `0` em 1 alvo!).
   - E6 `30%` Ignorar DEF aplica-se **SOMENTE** na Suprema (`ultimate`/`ultimate180`; delta `0` em `basic`/`skill`).
7. **Suite integral:** `node scripts/build-catalog.mjs --check`, `node scripts/verify-1to1.mjs` e `node scripts/level0-tests.mjs` verdes, preservando os 12 goldens.

---

# 5. Prompt Pronto para Executar no Antigravity (ou Codex)

```text
TAREFA: Implementar integralmente o LOTE 02 (personagens [1511] Aeon ★ Aha, [1402] Aglaea, [1405] Anaxa, [1015] Archer e [1302] Argenti) no repositório `xceella/honkai-deck`, seguindo 100% da especificação em `docs/lotes/Lote-02-especificacao.md` (branch `fix/saneamento-auditoria-secao-zero`).

Antes de implementar, o assistente confere a Seção 0 em docs/lotes/SECAO-0-VERIFICACAO.md e reabre as fontes. Aplicar as correções desta revisão. Divergências sem prova permanecem parciais, mesmo se uma meta abaixo pedir promoção integral.

REGRAS OBRIGATÓRIAS:
1. Base: partir da branch de trabalho mais recente dos lotes (após Lote 01) e criar `feat/lote-02-characters`. NÃO alterar `main`, NÃO abrir PR e NÃO fazer merge.
2. Preservar `"elation"` já aceito em `primaryScaling` e testar a resolução já implementada para o marcador `#{series_ref_skill_desc:UIText_SeriesSkillDescFormat,151129,2}` em `151102` sem vazamento de markup.
3. Preencher 100% das 45 tags (zero `unreviewed`) nos 5 personagens: promover `1402`, `1405`, `1015` e `1302` para `audited_full_e0_e6`; para `1511` Aeon ★ Aha, auditar tags + suporte E0–E6 e manter dano pessoal como Carry em `partial` (`elation_formula_pending`, fail-closed) sem aplicar Bônus de Dano% em Dano de Euforia.
4. Preservar os 12 cenários golden e todas as travas da Fase 3.1, Nível 0 e Lote 01; não expandir cones/relíquias/outros personagens fora do Lote 02.
5. Adicionar `scripts/lote02-tests.mjs` integrado ao `scripts/verify-1to1.mjs`, regenerar catálogo/manifesto/PWA e provar saída verde de `build-catalog.mjs --check`, `verify-1to1.mjs` e `level0-tests.mjs`.
6. Abrir o relatório final com `0. DADOS FALTANTES PARA CONFERÊNCIA DO USUÁRIO`.
```
