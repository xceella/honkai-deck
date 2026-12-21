# 0. DADOS FALTANTES PARA CONFERÊNCIA DO USUÁRIO

> **Saneamento v33 · 21/12/2026** — A [conferência da Seção 0](SECAO-0-VERIFICACAO.md) prevalece sobre hipóteses anteriores. Cabe ao revisor conferir as fontes. As especificações dos três lotes continuam em revisão e não autorizam promoção automática.

Auditoria profunda do **Lote 01** (`1001`, `1224`, `1321`, `1401`, `1308`) com base no arquivo local `Lote-01.md` (`Mar-7th/StarRailRes` PT @ `03907e798b46f9eb109a1f882055cdf49ce3d374`) e tira-teima mecânico no **Prydwen**.

Nenhuma lacuna abaixo recebeu valor presumido para liberar cálculo.

| Personagem / Item | Origem | Lacuna registrada | Situação e encaminhamento |
|---|---|---|---|
| **[1308] Acheron** | `items.json` (`131308`), `character_ranks.json` | Material EX sem `desc` e sem tabela numérica EX na revisão pinada | Mecânica completa (*A Glance Through Rime to Bone*) confirmada no Prydwen e validada 1:1 contra o vetor `3 · 1 · 1 · 0,8` (`TurnBasedGameData@2528556`). Mantém `sourceType: "external_summary"` em `js/ex-review.js` com texto PT extraído e conferido, sem promover para captura do cliente (`in_game_verified`). |
| **[1001] 7 de Março (Preservação)** | `signature_cones.json` | `semVínculoDeAssinatura` | Esperado (4★ sem cone 5★ exclusivo). Nenhuma lacuna de texto, nome ou parâmetro `#n`. |
| **[1224] 7 de Março (Caça)** | `signature_cones.json` | `semVínculoDeAssinatura` | Esperado (4★ sem cone 5★ exclusivo). Nenhuma lacuna de texto, nome ou parâmetro `#n`. |
| **[1321] A Dália** e **[1401] A Herta** | `StarRailRes` `03907e7` | Nenhuma lacuna de texto, nome ou parâmetro `#n` | 100% completos na fonte pinada. |
| **Estruturais esperados (5 personagens)** | `character_skills.json`, `character_skill_trees.json` | 5 `MazeNormal` sem `type_text` (`100106`, `122406`, `132106`, `140106`, `130806`), 25 nós de vínculo sem `name`/`desc` e 50 nós de propriedade sem `desc` | Esperado da estrutura do `StarRailRes`; já isolado em `missing-report.json`. |
| **Cones vinculados (`23050`, `23037`, `23024`)** | `data/cone_rules.json` | 43 tags `unreviewed` em cada cone assinatura | Mantidos em `phase3_partial` nesta rodada; serão auditados em profundidade na etapa dedicada de Cones (os textos S1–S5 não são exportados no `Lote-01.md`). |

---

# 1. Escopo, Base e Regras de Execução (Antigravity / Codex)

- **Repositório:** `xceella/honkai-deck`
- **Branch base após aprovação do saneamento:** `fix/saneamento-auditoria-secao-zero`. Criar nova branch `feat/lote-01-characters` a partir dela.
- **Proteções:** NÃO alterar `main` (`dbbb211`), NÃO sobrescrever branches anteriores, NÃO abrir PR e NÃO fazer merge.
- **Meta de cobertura:** promover os 5 personagens do Lote 01 (`1001`, `1224`, `1321`, `1401`, `1308`) para `auditStatus: "audited_full_e0_e6"`, preenchendo **100% das 45 tags** dos 8 eixos (zero `unreviewed` nos 5 IDs), atualizando `js/action-contract.js`, `js/character-effects.js`, `js/coverage.js`, `js/synergy-rules.js`, `js/ex-review.js`, `data/character_rules.json`, `data/missing-report.json`, manifesto/PWA (`v34`) e suíte de testes.
- **Compatibilidade obrigatória:** preservar os **12 cenários golden** e todas as regressões da Fase 3.1 e Nível 0 (incluindo os 4 goldens da Acheron E0/E2 com e sem EX).
- **Schema:** respeitar rigorosamente os tipos de domínio já definidos em `js/mechanics-schema.js` (especialmente o formato de `actionProfile` e `pathRequirement`).

---

# 2. Auditoria Profunda dos 5 Personagens

## 2.1. `[1001]` 7 de Março (A Preservação · Gelo · 4★ · Energia 120)

- **Status:** `catalog_only` → `audited_full_e0_e6`
- **Identidade:** 7 de Março Preservação (`1001`). Isolar totalmente de `1224` (A Caça) e `1413` (Noite Eterna).
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `providesMainHeal` → `false` (E6 cura apenas `4% PV máx + 106` por turno em aliados com Escudo, é cura complementar); `frequentDebuffer` → `false` (Congelamento só na Suprema com `65%` chance-base; o Rastro *Pureza* **remove** penalidade de aliado, não aplica em inimigo); `buffsDamage` → `false` (nenhum Bônus de Dano% para equipe; E4 soma `30% DEF` ao próprio Contra-Ataque).
  - **Confirmados (via Prydwen):** Contra-Ataque do Talento conta como **Ataque Extra** (`counterAttack: true`, `followUp: true`).

### Classificação completa das 45 tags (`1001`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: true`, `providesMainHeal: false`, `providesSecondaryHeal: true` *(condicional a E6 no aviso)*, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "def"` *(Escudo e parcela E4 escalam em DEF; multiplicadores base de ataque em ATQ)*, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: false`, `buffsDamage: false`, `buffsEffectHitRate: false`, `hasConditionalBranch: false` |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Suprema, Contra-Ataque/Ataque Extra (`basic`, `ultimate`, `followUp`; Perícia sem dano), `followUp: true`, `counterAttack: true`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: false`, `prefersSlowBuild: false`, `wantsToBeHit: false` *(aumenta aggro do aliado com Escudo >= 30% PV, não exige ser atingida)*, `delaysOrFreezesEnemy: true` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: false`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1001`)

- **`js/action-contract.js`:** ações ofensivas elegíveis = `basic`, `ultimate`, `followUp` (Contra-Ataque). Bloquear `skill` como ação de dano (Perícia concede apenas Escudo/Limpeza/Aggro). Sem invocação (`summonKind: "none"`).
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - Como suporte: não adiciona buffs ofensivos de atributos/camadas à equipe.
  - Como atacante própria (`normalized_100` em `basic`/`ultimate`/`followUp` E0–E3 e E5–E6): usa multiplicador normalizado em ATQ sem buffs inventados.
  - **E4 (`100104`):** adiciona parcela fixa de `+30% da DEF` de 7 de Março ao Dano do **Contra-Ataque**. Modelar o Contra-Ataque em `action_estimate` com a fórmula exata (`100%` Nv. 10 / `110%` Nv. 12 `ATQ` + `30% DEF` quando `eidolon >= 4`), isolado do `normalized_100` pela regra A03.
  - E1 (+6 Energia/congelado), E2 (Escudo inicial 24% DEF + 320), E4 (+1 ativação/rodada) e E6 (cura 4% PV máx + 106/turno) ficam em `dynamic` (fora do índice estático).
- **`js/synergy-rules.js`:**
  - `conflict`: **Escudo × Perda de PV** (já coberto automaticamente via `providesShield: true` contra Mydei, Castorice, Blade).
  - `conflict` / atenção leve: **Congelamento × Contra-Ataque/Aggro** quando combinada com carries que querem receber golpes (`wantsToBeHit`: Mydei, Clara, Yunli), alertando que Congelar reduz ataques inimigos (mesmo a Perícia aumentando aggro do aliado com `>= 30% PV`).
  - `dynamic`: Escudo alvo único (4 rodadas com Rastro *Reforço*) + limpeza de 1 penalidade (*Pureza*) + aumento de aggro no alvo com `>= 30% PV`; se `eidolon >= 1`, +6 Energia por alvo congelado; se `eidolon >= 2`, Escudo inicial automático; se `eidolon >= 6`, cura complementar de `4% PV máx + 106` por rodada em aliados com Escudo da Perícia.

---

## 2.2. `[1224]` 7 de Março (A Caça · Imaginário · 4★ · Energia 110)

- **Status:** `catalog_only` → `audited_full_e0_e6`
- **Identidade:** 7 de Março A Caça (`1224`). Isolar totalmente de `1001` (Preservação) e `1413` (Noite Eterna).
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `elation` → `false` (só menciona "A Euforia" na lista de Caminhos do Shifu); `heavySpConsumer` → `false` (é SP-positiva: usa Perícia 1× para designar o Shifu e depois gera SP com Básico comum); `wantsToBeHit` → `false` (texto do E2 sobre alvo principal); `deploysZoneOrField` → `false` ("presente no campo" refere-se ao Shifu vivo); `teamSpdAura` → `false` (o `+10%/10,8% VEL` é individual para o Shifu, não aura de equipe).
  - **Confirmados (via Prydwen):** Talento em 7 Cargas é **100% Avanço de Ação próprio** (`actionAdvance100: true`, `extraTurn: false`); **Ataque Extra só existe a partir do E2 (`122402`)**; *Domesticador de Marés* (`1224103`) entrega `+60% Dano CRIT` e `+36% Efeito de Quebra` ao Shifu por 2 rodadas após o Básico Aprimorado.

### Classificação completa das 45 tags (`1224`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "atk"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: true` *(+60% Dano CRIT ao Shifu)*, `buffsDamage: false` *(+80%/88% Dano do Talento é apenas pessoal)*, `buffsEffectHitRate: false`, `hasConditionalBranch: true` *(ramo da Perícia muda conforme o Caminho do Shifu)* |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Básico Aprimorado, Suprema, Ataque Extra condicional a E2+ (`basic`, `enhancedBasic`, `ultimate`, `followUp` em E2+; Perícia sem dano), `followUp: true` *(restrito a E2+ no `action-contract.js`)*, `counterAttack: false`, `elation: false`, `breakAttack: true` *(reduz Tenacidade pela fraqueza do Shifu + +36% Efeito de Quebra ao Shifu)* |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: true` *(próprio ao atingir 7 Cargas)*, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: true` *(E1 +10% VEL com Shifu em campo)*, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: false`, `spGenerator: true`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1224`)

- **`js/action-contract.js`:**
  - Ações elegíveis quando Carry: `basic` (ATQ Básico comum), `enhancedBasic` (ou opção explícita de ATQ Básico Aprimorado no cenário de `basic`), `ultimate`, e **`followUp` SOMENTE quando `eidolon >= 2`** (bloquear `followUp` em E0–E1!). Bloquear `skill` como ação de dano.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **Como suporte/sub-DPS (designando o Carry como Shifu, exige outro aliado no time):**
    - Perícia (`122402`): **`+10%` (E0–E2, Nv. 10) / `+10,8%` (E3–E6, Nv. 12) VEL** em combate para o Shifu (sobre VEL base do Shifu, não altera `preConv` da ficha).
    - Rastro *Domesticador de Marés* (`1224103`, cenário ativo por padrão ao planejar janela de buff): **`+60% Dano CRIT`** e **`+36% Efeito de Quebra`** para o Shifu por 2 rodadas.
    - E1 (`122401`): **`+10% VEL`** pessoal para a própria 7 de Março enquanto houver Shifu em campo.
  - **Como Carry (ações próprias):**
    - Talento (`122404`, restrito ao **ATQ Básico Aprimorado**): **`+80%` (E0–E4, Nv. 10) / `+88%` (E5–E6, Nv. 12) Bônus de Dano** (não vaza para Básico comum, Suprema nem Ataque Extra E2!).
    - **E6 (`122406`, restrito ao ATQ Básico Aprimorado pós-Suprema):** **`+50% Dano CRIT`** adicional (não vaza para outros ataques!).
    - **Fail-closed:** os golpes extras probabilísticos do Básico Aprimorado (`60%/80%` chance fixa de +1 a +3 golpes) e o Dano Adicional por golpe (`20%/22%` ATQ com Shifu DPS) NÃO entram como multiplicador inventado em `normalized_100`.
- **`js/synergy-rules.js`:**
  - `synergy`: exibe o ramo ativo do Shifu conforme o Caminho do Carry:
    - Se Carry for Erudição/Destruição/Caça/Recordação/Euforia → *"Shifu DPS: 7 de Março ganha Dano Adicional do elemento do Shifu (20%/22% ATQ) e concede +10%/10,8% VEL, +60% Dano CRIT e +36% Efeito de Quebra."*
    - Se Carry for Harmonia/Inexistência/Preservação/Abundância → *"Shifu Suporte/Sustain: 7 de Março ganha +100% Redução de Tenacidade em seus Básicos/E2."*
  - `synergy`: em `E0–E1`, informa que Ataque Extra está bloqueado (desbloqueado apenas em E2).
  - `dynamic`: SP-positiva (Perícia 1× no início; Básico Aprimorado não gera SP), Avanço próprio de 25% no início (*Vôo do Cisne*) e 100% ao atingir 7 Cargas, quebra de Tenacidade pelo elemento do Shifu (*Filigrana*), +5 Energia/rodada em E4, e alerta leve se o Shifu tiver `prefersSlowBuild: true` (o `+10%/10,8% VEL` em combate não quebra Poetisa `124`, mas altera a velocidade em luta).

---

## 2.3. `[1321]` A Dália (A Inexistência · Fogo · 5★ · Energia 130)

- **Status:** `phase3_partial` (E0) → `audited_full_e0_e6`
- **Assinatura:** `[23050]` *Nunca Esqueça Sua Chama* (`phase3_partial`)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos críticos):** `providesShield` → `false` e `providesMainHeal` → `false` (o Rastro `1321101` *reage* a receber Cura ou Escudo de um aliado para renovar por 3 rodadas; ela NÃO cura nem dá escudo!); `wantsToBeHit` → `false`; `heavySpConsumer` → `false` (renova Campo a cada 3 rodadas e ainda gera +1 SP a cada 2 Ataques Extras via `1321102`); `actionAdvance100` → `false`; `teamActionAdvance` → `false` (o E6 dá +20% apenas aos Pares de Dança, registrado em `dynamic`).
  - **Confirmados (via Prydwen):**
    - O Campo da Perícia (`132102`) é **Campo/Zona normal** (`deploysZoneOrField: true`, `fieldTicksOnOwnTurn: true`, `exclusiveTerritory: false`) — não conflita com Territórios exclusivos de Castorice/Phainon. A Técnica (`132107`) é Dimensão Especial de mapa.
    - Rastro *Dar Lugar ao Novo* (`1321103`): o `+30% VEL` por 2 rodadas vale para qualquer aliado que implante Fraqueza; já o `+20` Redução de Tenacidade de Fogo fixa e a **regeneração de `10%` da Energia Máxima (teto `50%`)** valem **apenas para aliados de Fogo que implantam Fraqueza ao atacar** (ex.: Vaga-lume `1310` e a própria A Dália na Suprema).

### Classificação completa das 45 tags (`1321`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: true` *(condicional: apenas aliado de Fogo que implanta Fraqueza via `1321103`)*, `scalesWithAllyMaxEnergy: true` *(10% da Energia Máxima desse aliado de Fogo, teto 50%)* |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "break"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: false`, `buffsDamage: false`, `buffsEffectHitRate: false`, `hasConditionalBranch: true` *(condição de Cura/Escudo para renovar `1321101` + ramo de aliado de Fogo implantando Fraqueza em `1321103`)* |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia, Suprema, Ataque Extra (`basic`, `skill`, `ultimate`, `followUp`), `followUp: true`, `counterAttack: false`, `elation: false`, `breakAttack: true` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false` *(E6 +20% nos Pares de Dança em `dynamic`)*, `extraTurn: false`, `teamSpdAura: false` *(+30% VEL condicional ao implante de Fraqueza)*, `selfSpeed: true`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: true`, `fieldTicksOnOwnTurn: true` |
| **8. Composição e SP** | `pathRequirement: false`, `chrysosHeir: false`, `frequentDebuffer: true` *(Murchar, implante de Fraqueza, E2 RES, E4 Vulnerabilidade)*, `heavySpConsumer: false`, `spGenerator: true` *(+1 SP a cada 2 Ataques Extras via `1321102`)*, `enablesSuperBreak: true`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1321`)

- **`js/action-contract.js`:** ações elegíveis = `basic`, `skill`, `ultimate`, `followUp`.
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **E0 (base):**
    - Perícia (`132102`, Campo ativo): `+50%` Eficiência de Quebra de Fraqueza da equipe + habilita Superquebra mesmo contra inimigos sem Quebra de Fraqueza.
    - Suprema (`132103`, *Murchar* ativo): **`-18%` Redução de DEF** (E0–E2) / **`-20%` Redução de DEF** (E3–E6, Nv. 12) em todos os inimigos + implante de Fraqueza dos Pares de Dança.
    - Rastro *Mais um Funeral* (`1321101`): **`+24% preConv(Efeito de Quebra de A Dália) + 50%`** de Efeito de Quebra para **outros aliados** (nunca realimenta `preConv` nem a própria A Dália).
    - Rastro *Dar Lugar ao Novo* (`1321103`): `+30% VEL` em combate para a própria A Dália (após Suprema implantando Fraqueza) e para aliados que implantem Fraqueza (como Vaga-lume, Boothill, Loba Prateada, Anaxa).
  - **E1 (`132101`):** estende Superquebra do Talento (`60%`/`66%`) a todos os aliados + `+40%` adicional nos Pares de Dança (registrado nas camadas/detalhes de Superquebra; Redução de Tenacidade fixa de `25%` 1× por inimigo em `dynamic`).
  - **E2 (`132102`):** **`-20% RES a Todos os Tipos`** (camada Redução de RES) enquanto em campo + *Murchar* automático em inimigos novos.
  - **E3 (`132103`):** Redução de DEF de *Murchar* sobe de `18%` para **`20%`** (e níveis de Suprema/Básico).
  - **E4 (`132104`):** **`+12% Vulnerabilidade`** (Dano Recebido por todos os inimigos por 2 rodadas após Ataque Extra) + 5 instâncias extras no Ataque Extra (total 10, registrado em `dynamic`).
  - **E5 (`132105`):** níveis de Perícia/Talento (Superquebra `60%/200%` → `66%/220%`).
  - **E6 (`132106`):** **`+150% Efeito de Quebra`** para o Par de Dança (Carry) + Avanço de Ação de `20%` nos Pares de Dança após Ataque Extra (em `dynamic`).
- **`js/synergy-rules.js` (ajustes específicos para evitar falso positivo de Energia!):**
  - **Regra de Energia condicional (`grantsAllyEnergy`):** para `1321`, NÃO disparar conflito de *"Energia desperdiçada"* contra titulares `zero_counter` não-Fogo (ex.: Acheron/Castorice/Phainon), pois `1321103` só gera Energia para aliado de **Fogo** que implanta Fraqueza. Em vez disso, disparar `synergy` positiva quando há aliado de Fogo com implante (ex.: Vaga-lume `1310`): *"Dar Lugar ao Novo ativo: +30% VEL, +20 Tenacidade de Fogo e +10% Energia Máxima (até 50%) ao implantar Fraqueza."*
  - **Alerta de time sem Cura/Escudo (`dynamic`):** se nenhum aliado no time possuir `providesMainHeal`, `providesSecondaryHeal` ou `providesShield`, avisar: *"Time sem Cura ou Escudo: o bônus de Efeito de Quebra de Mais um Funeral (24% + 50%) dura apenas 1 rodada inicial e não será renovado por 3 rodadas."*
  - `dynamic`: Superquebra ativa mesmo em inimigos sem barra quebrada (inclusive barra travada se houver fraqueza compatível), +50% Eficiência de Quebra, +1 SP a cada 2 Ataques Extras (`1321102`), +25% Tenacidade fixa 1×/inimigo no E1, +20% Avanço nos Pares de Dança no E6.

---

## 2.4. `[1401]` A Herta (A Erudição · Gelo · 5★ · Energia 220)

- **Status:** `phase3_partial` (E0) → `audited_full_e0_e6`
- **Assinatura:** `[23037]` *Ao Véu Inalcançável* (`phase3_partial`)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `deploysZoneOrField` → `false` (E6 apenas conta inimigos em campo).
  - **Confirmados (via Prydwen):**
    - "Age imediatamente" na Suprema (`140103`) é **100% Avanço de Ação próprio** (`actionAdvance100: true`, `extraTurn: false`) — consome 1 rodada de buffs externos!
    - Energia Máxima `220` maximiza imediatamente o ornamento **Vida Cósmica (`328`, `+32% Dano`)** e escala muito bem com o Dano Verdadeiro da **Desbravadora da Recordação (`8008`)**.
    - E4 concede `+12% VEL` a todos os aliados da **Erudição** na equipe.

### Classificação completa das 45 tags (`1401`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "standard"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "atk"`, `buffsAtk: false` *(+80%/88% ATQ pessoal na Suprema)*, `buffsHp: false`, `buffsCrit: true` *(+80% Dano CRIT para toda a equipe com >= 2 Erudição)*, `buffsDamage: false` *(+50% Dano de Gelo pessoal com 42 Interpretações na Perícia Aprimorada)*, `buffsEffectHitRate: false`, `hasConditionalBranch: true` *(requisito >= 2 Erudição + variação por número de inimigos no E6)* |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia, Perícia Aprimorada, Suprema (`basic`, `skill`, `enhancedSkill`, `ultimate`; sem Ataque Extra), `followUp: false`, `counterAttack: false`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: true` *(próprio 100% na Suprema + 35% no E2)*, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: true` *(condicional a E4+ e restrito a aliados da Erudição)*, `selfSpeed: true` *(via E4 +12% VEL)*, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement` = Erudição (`>= 2` na equipe, preservando formato do schema), `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: true`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1401`)

- **`js/action-contract.js`:** ações elegíveis = `basic`, `skill`, `enhancedSkill` (Perícia Aprimorada *Presta Atenção*), `ultimate`. Bloquear `followUp` (quem tem Ataque Extra é a Herta 4★ `1013`, não A Herta `1401`!).
- **`js/character-effects.js` & `js/coverage.js` (E0–E6):**
  - **Rastro *Mensagem de Além do Véu* (`1401102`):** se houver `>= 2` personagens da **Erudição** na equipe (contando A Herta), concede **`+80% Dano CRIT`** para **todos os aliados** (e dobra o bônus por acúmulo de *Interpretação*).
  - **Suprema (`140103`):** buff pessoal de **`+80% ATQ`** (E0–E4, Nv. 10) / **`+88% ATQ`** (E5–E6, Nv. 12) por 3 rodadas.
  - **Rastro *Honestidade Indiferente* (`1401101`):** **`+50% Dano de Gelo`** pessoal **exclusivo** da ação `enhancedSkill` (*Presta Atenção*) quando o alvo principal tem `42` acúmulos de *Interpretação* (não vaza para `basic`, `skill` ou `ultimate`!).
  - **E4 (`140104`):** **`+12% VEL`** em combate para todos os personagens do Caminho da **Erudição** na equipe (incluindo A Herta).
  - **E6 (`140106`):** **`+20% PEN de RES a Gelo`** permanente para A Herta.
  - **Separação `normalized_100` vs `action_estimate` (A03):**
    - Em `normalized_100`, entram exatamente `+80% Dano CRIT` (se >=2 Erudição), `+80%/88% ATQ` da Suprema, `+50% Dano Gelo` (somente em `enhancedSkill` com 42 acúmulos), E4 `+12% VEL` (Erudição) e E6 `+20% PEN de RES a Gelo`.
    - Os ganhos de **multiplicador real de habilidade** — **Talento** (`+8%/+16%` Nv. 10 ou `+8,8%/+17,6%` Nv. 12 em E3 por acúmulo de *Interpretação*, até 42), **E1** (`+50%` dos acúmulos extras = até 63 efetivos no golpe principal), **Rastro *Paisagem Faminta de Vacua*** (`+1%` por *Resposta* até `+99%` na Suprema) e **E6 multiplicador da Suprema** (`+140% / +250% / +400%` para `>=3 / 2 / 1` inimigos) — entram SOMENTE quando avaliados em **`action_estimate`** (`enhancedSkill` ou `ultimate` identificados com escopo de alvos), nunca misturados na chave `normalized_100`.
    - **E2 (`140102`):** +1 *Inspiração* inicial/pós-Suprema e `+35%` Avanço após Perícia Aprimorada → puramente rotacional, registrado em `dynamic` (informar claramente na faixa E2 que o ganho é de frequência/rotação).
- **`js/synergy-rules.js`:**
  - `synergy`: contador explícito de Erudição (`2/2` → `+80% Dano CRIT para equipe e dobro de Interpretação ativos`; `1/2` → alerta de que faltou um segundo personagem da Erudição, desativando `+80% Dano CRIT` e metade do escalamento de *Interpretação*).
  - `synergy`: se `eidolon >= 4`, informar `+12% VEL` ativo nos aliados da Erudição; se equipado `328` (Vida Cósmica) ou acompanhada de `8008` (RMC), destacar sinergia de `220` Energia Máxima.
  - `conflict` / atenção: se `eidolon >= 4` e algum aliado da Erudição usar `prefersSlowBuild: true`, avisar sobre `+12% VEL` em combate.
  - `dynamic`: Avanço 100% próprio na Suprema (alerta: consome 1 turno de buffs externos!), regeneração fixa de Energia por alvos atingidos por aliados (`3 × alvos`, mín 3 com 2 Erudição, máx 5), E1 reset em 15 acúmulos, E2 +1 Inspiração e +35% Avanço, alto consumo de SP (mitigado pelo cone `23037`).

---

## 2.5. `[1308]` Acheron (A Inexistência · Raio · 5★ · Energia 0) + EX `[131308]`

- **Status:** `phase3_partial` (E0–E3 + EX) → `audited_full_e0_e6` + EX
- **Assinatura:** `[23024]` *Ao Longo da Margem Transitória* (`phase3_partial`)
- **Filtragem do scanner (`Mapa-de-ocorrencias.json`):**
  - **Descartados (falsos positivos):** `deploysZoneOrField` → `false` ("no campo de batalha" não é Zona/Campo); `frequentDebuffer` → `false` (Acheron *depende* de aliados aplicadores de penalidade para gerar Sonho Retalhado; não é suporte debuffer para o time); `breakAttack` → `false` (ignorar tipo de fraqueza não faz dela carry de Quebra).
  - **Confirmados (via Prydwen + `Lote-01.md`):**
    - `energyModel: "zero_counter"` (9 Sonhos Retalhados; Energia 0).
    - **EX Eidolon (`131308`, independente de E0–E6):** 1×/turno da Acheron quando aliado ataca alvo com Nó Rubro → Ataque Extra em área (`300% ATQ`) + 6 ricochetes aleatórios (`80% ATQ`, fora do índice) + 1 Sonho + 1 Nó. **Conta como Dano de Suprema** (portanto herda bônus de Suprema, **E4 `8%` Vulnerabilidade de Suprema** e **E6 `+20%` PEN de RES de Suprema**) e **recebe *O Abismo***. NÃO herda a Redução de RES de `20%/22%` do Talento (que dura apenas durante a Perícia Suprema).
    - **E6 (`130806`):** `+20% PEN de RES a Todos os Tipos` no Dano de Suprema **e** converte ATQ Básico e Perícia em **Dano de Suprema** (passam a herdar bônus de Dano de Suprema, E4 `8%` Vuln de Suprema e E6 `+20%` PEN de RES de Suprema — mas NÃO herdam os `-20%/22%` RES do Talento).

### Classificação completa das 45 tags (`1308`)

| Eixo | Tags e valores definitivos |
|---|---|
| **1. Recurso e Energia** | `energyModel: "zero_counter"`, `grantsAllyEnergy: false`, `scalesWithAllyMaxEnergy: false` |
| **2. Invocações** | `summonKind: "none"`, `grantsSummonToAlly: false`, `buffsSummon: false` |
| **3. Sobrevivência** | `selfHpDrain: false`, `teamHpDrain: false`, `wantsHpLoss: false`, `convertsHealToCharge: false`, `providesShield: false`, `providesMainHeal: false`, `providesSecondaryHeal: false`, `reducesDamageTaken: false` |
| **4. Escala e Ramos** | `primaryScaling: "atk"`, `buffsAtk: false`, `buffsHp: false`, `buffsCrit: false` *(E1 +18% Chance de CRIT é pessoal)*, `buffsDamage: false` *(Núcleo Trovejante +90% e O Abismo são pessoais)*, `buffsEffectHitRate: false`, `hasConditionalBranch: true` *(O Abismo 1/2 Inexistência com redução em E2 + conversão E6 + disparo EX com aliado)* |
| **5. Ações e Gatilhos** | `actionProfile` = Básico, Perícia, Suprema + disparo EX condicional a `exEidolon && hasAlly` (`basic`, `skill`, `ultimate`, `exProc`), `followUp: false` *(sem EX não tem Ataque Extra; no `action-contract.js` e `synergy-rules.js` o disparo EX é tratado como Ataque Extra que conta como Suprema somente com `exEidolon === true`)*, `counterAttack: false`, `elation: false`, `breakAttack: false` |
| **6. Ritmo, VEL e Aggro** | `actionAdvance100: false`, `teamActionAdvance: false`, `extraTurn: false`, `teamSpdAura: false`, `selfSpeed: false`, `prefersSlowBuild: false`, `wantsToBeHit: false`, `delaysOrFreezesEnemy: false` |
| **7. Território / Campo** | `exclusiveTerritory: false`, `deploysZoneOrField: false`, `fieldTicksOnOwnTurn: false` |
| **8. Composição e SP** | `pathRequirement` = Inexistência (`2` aliados em E0–E1; `1` aliado em E2+, preservando formato do schema), `chrysosHeir: false`, `frequentDebuffer: false`, `heavySpConsumer: true`, `spGenerator: false`, `enablesSuperBreak: false`, `dotApplier: false`, `dotDetonator: false` |

### Regras de combate, contrato de ações e avisos (`1308`)

- **`js/action-contract.js`:**
  - Ações elegíveis: `basic`, `skill`, `ultimate` (e `exProc` apenas quando `exEidolon === true` e há pelo menos 1 aliado no time).
  - **Conversão E6 (`eidolon >= 6`):** `basic` e `skill` recebem flag de tipo efetivo `countsAsUltimate: true` (igual a `ultimate` e `exProc`), mas somente `ultimate` recebe `isActualUltimateWindow: true` (para aplicar a Redução de RES de `20%/22%` do Talento).
- **`js/character-effects.js` & `js/coverage.js` (E0–E6 + EX):**
  - **E0–E3 (preservado 100% igual à Fase 3.1 para manter os 4 goldens):**
    - *O Abismo*: `1,00×` / `1,15×` / `1,60×` (conforme nº de aliados da Inexistência e E2).
    - *Núcleo Trovejante*: até `+90% Dano` (`3 × 30%`).
    - Talento (`130804`, somente durante `ultimate`): **`-20%` RES** (E0–E4, Nv. 10) / **`-22%` RES** (E5–E6, Nv. 12).
    - E1 (`130801`): **`+18% Chance de CRIT`** contra inimigo com penalidade.
    - E2 (`130802`): requisito de Inexistência reduzido em 1 (+ 1 Sonho/Nó no início do turno em `dynamic`).
    - E3 (`130803`): Suprema Nv. 12 (`401,76%` alvo único / `324%` outros) e Básico Nv. 7.
  - **Novos — E4–E6:**
    - **E4 (`130804`):** **`+8% Vulnerabilidade a Dano de Suprema`** em todos os inimigos (camada Vulnerabilidade; aplica-se em `ultimate`, `exProc` e — em E6 — em `basic` e `skill`!).
    - **E5 (`130805`):** Redução de RES do Talento durante `ultimate` sobe de `20%` para **`22%`** (e Perícia Nv. 12).
    - **E6 (`130806`):** **`+20% PEN de RES a Todos os Tipos`** (camada PEN de RES) em qualquer ataque com `countsAsUltimate: true` (`ultimate`, `exProc`, `basic` em E6 e `skill` em E6) + `basic` e `skill` passam a herdar bônus de Dano de Suprema (sets/cones/suportes) e a Vulnerabilidade de `8%` do E4.
  - **EX (`131308` em `js/ex-review.js`):**
    - Manter `sourceType: "external_summary"` com nota citando a conferência no Prydwen e no vetor `3 · 1 · 1 · 0,8` do `TurnBasedGameData@2528556`.
    - Em `exProc` (`action_estimate` de `3,00×` ATQ em área + *O Abismo*): aplicar também **E4 (`+8%` Vuln de Suprema)** e **E6 (`+20%` PEN de RES de Suprema)** quando Acheron estiver em E4+/E6, mantendo os 6 ricochetes aleatórios de `80%` fora do índice estático.
- **`js/synergy-rules.js`:**
  - `synergy`: contagem de Inexistência (`0/2`, `1/2`, `2/2` em E0–E1; `0/1`, `1/1` em E2+) e confirmação explícita se E6 converteu Básico/Perícia em Dano de Suprema ou se EX está ativo com aliado.
  - `conflict`: mantém alerta de **Energia desperdiçada** contra baterias genéricas (`Huohuo`, `Sunday`, `Tingyun`) — mas SEM falso positivo com `1321` A Dália.
  - `dynamic`: alerta educativo se o time tiver **zero aliados com `frequentDebuffer: true`** (*"Acheron depende de aliados que apliquem penalidades com frequência para carregar Sonho Retalhado"*); em EX ligado, nota sobre 1 disparo por turno da Acheron + 6 ricochetes aleatórios de `80%` + geração de 1 Sonho e 1 Nó fora do índice; em E2, +1 Sonho/Nó no início do turno; em E6, quebra universal em Básico/Perícia.

---

# 3. Testes Obrigatórios do Lote 1 (`scripts/lote01-tests.mjs` integrado ao `verify-1to1.mjs`)

1. **Integridade de schema e zero `unreviewed`:** comprovar que `1001`, `1224`, `1321`, `1401` e `1308` estão com `auditStatus === "audited_full_e0_e6"` e **0 tags `unreviewed`** entre as 45 tags em `data/missing-report.json`.
2. **`[1001]` 7 de Março Preservação:**
   - Ação `skill` bloqueada como ataque; `followUp` (Contra-Ataque) permitido.
   - E4 `action_estimate` do Contra-Ataque sobe estritamente ao aumentar DEF (`100%/110% ATQ + 30% DEF`) e tem chave incompatível com `normalized_100`.
   - `1001` + `1404` Mydei (ou `1407` Castorice) gera `conflict` de Escudo × Perda de PV; `1001` + `1107` Clara gera aviso de Congelamento × Contra-Ataque.
   - E6 ativa nota `dynamic` de cura complementar; E0–E5 não ativa.
3. **`[1224]` 7 de Março Caça:**
   - `followUp` **bloqueado** em E0–E1 e **liberado** em E2+.
   - Como suporte de Carry: entrega `+10% VEL` (E0–E2) → `+10,8% VEL` (E3+), `+60% Dano CRIT` e `+36% Efeito de Quebra` ao Shifu.
   - Como Carry: `+80%/88% Dano` do Talento e `+50% Dano CRIT` do E6 aplicam-se SOMENTE ao ATQ Básico Aprimorado (delta `0` no Básico comum e na Suprema!).
   - Ramo de Caminho no `synergy-rules.js`: diferencia Shifu DPS vs. Shifu Suporte/Sustain.
4. **`[1321]` A Dália:**
   - E0 (`-18% DEF`), E2 (`-20% RES`), E3 (`-20% DEF`), E4 (`+12% Vulnerabilidade`), E6 (`+150% Efeito de Quebra` no Par de Dança) geram deltas reais e monotônicos corretos.
   - Rastro `1321101` usa `preConv` (sem realimentação de Efeito de Quebra).
   - `1321` + `1308` Acheron **NÃO** dispara conflito falso de Energia desperdiçada nem de Escudo × PV.
   - `1321` sem aliado de Cura/Escudo dispara alerta educativo de duração de 1 rodada em *Mais um Funeral*; `1321` + `1310` Vaga-lume dispara sinergia positiva de *Dar Lugar ao Novo*.
5. **`[1401]` A Herta:**
   - Com 2 Erudição: `+80% Dano CRIT` para equipe ativa; com 1 Erudição: desativado + aviso em `synergy-rules.js`.
   - `+50% Dano de Gelo` (42 acúmulos) aplica-se SOMENTE na Perícia Aprimorada (delta `0` em Básico e Suprema).
   - E4 aplica `+12% VEL` em aliados da Erudição; E5 sobe ATQ da Suprema de `80%` para `88%`; E6 aplica `+20% PEN de RES a Gelo`.
   - `followUp` bloqueado para `1401`; `action_estimate` de Perícia Aprimorada/Suprema isolado de `normalized_100`.
6. **`[1308]` Acheron + EX:**
   - Todos os 4 goldens anteriores (`AcheronE0`, `AcheronE0EX`, `AcheronE2`, `AcheronE2EX`) permanecem idênticos.
   - E4 adiciona `+8% Vulnerabilidade` apenas em ataques `countsAsUltimate` (entra em Suprema e EX; em E4 não entra em Perícia/Básico).
   - E5 sobe Redução de RES do Talento de `20%` para `22%` apenas na `ultimate` (não vaza para `exProc`, `basic` ou `skill`).
   - E6 adiciona `+20% PEN de RES` em `ultimate`, `exProc`, `basic` e `skill`, e faz `basic`/`skill` herdarem E4 `+8%` Vuln e bônus de Dano de Suprema (sem herdar `-22%` RES do Talento).
   - Sem aliado `frequentDebuffer`, `synergy-rules.js` emite alerta educativo de geração lenta de Sonho Retalhado.
7. **Suite integral:** `node scripts/build-catalog.mjs --check`, `node scripts/verify-1to1.mjs`, `node scripts/level0-tests.mjs` e ensaio Edge `v33 → v34` verdes.

---

# 4. Prompt Pronto para Executar no Antigravity (ou Codex)

```text
TAREFA: Implementar integralmente o LOTE 01 (personagens [1001] 7 de Março Preservação, [1224] 7 de Março Caça, [1321] A Dália, [1401] A Herta e [1308] Acheron + EX) no repositório `xceella/honkai-deck`, seguindo 100% da especificação em `docs/lotes/Lote-01-especificacao.md` (branch `fix/saneamento-auditoria-secao-zero`).

Antes de implementar, o assistente confere a Seção 0 em docs/lotes/SECAO-0-VERIFICACAO.md e reabre as fontes. Aplicar as correções desta revisão. Divergências sem prova permanecem parciais, mesmo se uma meta abaixo pedir promoção integral.

REGRAS OBRIGATÓRIAS:
1. Base: partir da revisão aprovada de `fix/saneamento-auditoria-secao-zero` e criar a branch `feat/lote-01-characters`. NÃO alterar `main`, NÃO abrir PR e NÃO fazer merge.
2. Escopo estrito: promover SOMENTE os 5 personagens (`1001`, `1224`, `1321`, `1401`, `1308`) para `auditStatus: "audited_full_e0_e6"`, com todas as 45 tags preenchidas (zero `unreviewed` nos 5 IDs), atualizando `data/character_rules.json`, `js/action-contract.js`, `js/character-effects.js`, `js/coverage.js`, `js/synergy-rules.js`, `js/ex-review.js`, `data/missing-report.json`, manifesto/PWA (`v34`) e testes (`scripts/lote01-tests.mjs` integrado ao `scripts/verify-1to1.mjs`).
3. Não alterar nenhum dos 12 cenários golden existentes nem expandir cones/relíquias/outros personagens fora do Lote 01.
4. Respeitar os domínios exatos de `js/mechanics-schema.js`, a separação `normalized_100` vs `action_estimate` (A03) e a fotografia congelada `preConv`.
5. Rodar e provar saída verde de:
   - `node scripts/build-catalog.mjs --check`
   - `node scripts/verify-1to1.mjs`
   - `node scripts/level0-tests.mjs`
   - ensaio local no Microsoft Edge (`v33 → v34`) e GitHub Actions verde na branch `feat/lote-01-characters`.
6. Abrir o relatório final com a Seção `0. DADOS FALTANTES PARA CONFERÊNCIA DO USUÁRIO` conforme `AGENTS.md`.
```
