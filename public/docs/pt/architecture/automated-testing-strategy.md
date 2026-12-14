# Estratégia de Testes Automatizados & Arquitetura de Verificação

## Espiral de Testes de Pressman, Troféu de Verificação, Técnicas de Projeto, Test Doubles & Ratchets de Cobertura

Este documento codifica a arquitetura de verificação e validação, a taxonomia multinível de testes, as técnicas formais de projeto de testes, os test doubles e os ratchets de qualidade automatizados deste repositório. Ele unifica a **Espiral de Estratégia de Testes em 4 Níveis de Roger Pressman** (Pressman & Maxim, 2020) e a **ISO/IEC/IEEE 29119** com a **Pirâmide / Troféu de Testes** (Cohn, 2009; Fowler, 2012), estabelecendo uma base formal de engenharia aplicável a qualquer linguagem, framework ou ambiente de execução.

---

## 1. Fundamentos Teóricos da Verificação & Validação de Software

Na engenharia de sistemas (**ISO/IEC/IEEE 15288** e **ISO/IEC/IEEE 29119-1:2022**), a garantia de qualidade de software equilibra duas disciplinas complementares formalizadas por Barry Boehm (1981):

- **Verificação:** *"Estamos construindo o produto da forma correta?"* Assegura que o software está rigorosamente de acordo com suas especificações arquiteturais, contratos de tipos e invariantes de domínio.
- **Validação:** *"Estamos construindo o produto certo?"* Garante que o software atende aos requisitos dos stakeholders, cenários operacionais e atributos de qualidade ISO/IEC 25010 no ambiente de destino.

```
       Escalação de Custo de Defeitos (Curva Econômica de Boehm)
Custo
  ▲
100x│                                          ● Incidente em Produção
    │
 10x│                           ● Defeito em Integração
    │
  1x│            ● Captura em Teste Unitário
    └────────────┴──────────────┴──────────────┴─────────────►
               Design         Build          Deploy     Ciclo de Vida
```

A engenharia empírica de software demonstra que o custo de mitigação de defeitos aumenta exponencialmente ao longo das fases do ciclo de vida. Um defeito interceptado durante testes unitários incorre em um custo de $1\times$. O mesmo defeito descoberto na integração custa $10\times$, e em produção escala para $100\times$ ou mais devido a incidentes, recuperação de dados e ciclos emergenciais de deploy.

Uma estratégia rigorosa de testes automatizados contém o custo de correção de defeitos e sustenta a velocidade de entrega.

---

## 2. A Espiral de Pressman & Arquitetura Unificada Multicamadas

Em vez de tratar modelos de teste como mutuamente exclusivos, este repositório integra dois eixos ortogonais complementares:

1. **Simetria de Ciclo de Vida & Rastreabilidade de Artefatos (Espiral de Testes de Pressman & ISO/IEC/IEEE 29119):** Pareia simetricamente cada artefato construtivo a um nível de teste correspondente: avançando para dentro na construção (`Engenharia de Sistemas` $\to$ `Requisitos` $\to$ `Arquitetura do Software` $\to$ `Código`) e desenrolando para fora na verificação e validação (`Unidade` $\to$ `Integração` $\to$ `Validação` $\to$ `Sistema`).
2. **Economia de Execução & Distribuição de Volume (Pirâmide de Cohn/Fowler & Troféu de Verificação):** Distribui volume de testes e orçamentos de latência entre camadas para interceptar defeitos o mais cedo e barato possível na curva $1\times / 10\times / 100\times$ de Boehm.

```
             ┌─────────────────────────────────────────────────────────────┐
             │  Nível 4: Teste de Sistema (Sistêmico & Qualidade ISO 25010)│
             │  ┌───────────────────────────────────────────────────────┐  │
             │  │  Nível 3: Teste de Validação (Requisitos / UAT)       │  │
             │  │  ┌─────────────────────────────────────────────────┐  │  │
             │  │  │  Nível 2: Teste de Integração (Portas/Contratos)│  │  │
             │  │  │  ┌───────────────────────────────────────────┐  │  │  │
             │  │  │  │  Nível 1: Teste de Unidade (Caixa-Branca) │  │  │  │
  ESPIRAL DE │  │  │  │───────────────────────────────────────────│  │  │  │ TESTE
  ═══════════╪══╪══╪══╪═══════════════════════════════════════════╪══╪══╪══╪════════►
  CONSTRUÇÃO │  │  │  │                  Código                   │  │  │  │ (SAÍDA)
             │  │  │  └───────────────────────────────────────────┘  │  │  │
             │  │  │        Arquitetura do Software / Design         │  │  │
             │  │  └─────────────────────────────────────────────────┘  │  │
             │  │            Requisitos (ISO/IEC/IEEE 29148)            │  │
             │  └───────────────────────────────────────────────────────┘  │
             │         Engenharia de Sistemas (ISO/IEC/IEEE 15288)         │
             └─────────────────────────────────────────────────────────────┘
               Construção (Entrada): Eng. Sistemas ─► Req ─► Arquitetura ─► Código
               Teste (Saída):        Unidade ─► Integração ─► Validação ─► Sistema
```

### Mapeamento Unificado de Rastreabilidade & Economia

| Nível na Espiral | Artefato de Engenharia Pareado | Disciplina de Boehm | Lente de Teste | Tier & Orçamento | Escopo Primário |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Nível 1: Unidade** | **Código** | Verificação | Caixa-Branca | **Tier 1** ($< 5\text{ms}$) | Funções puras, entidades de domínio, value objects, invariantes |
| **Nível 2: Integração** | **Arquitetura do Software / Design** | Verificação | Caixa-Cinza | **Tier 2** ($< 100\text{ms}$) | Portas/adaptadores hexagonais, schemas, paridade i18n, costuras |
| **Nível 3: Validação** | **Requisitos (ISO 29148)** | Validação | Caixa-Preta | **Tier 3a** (Segundos) | Aceitação via RTM, ATDD/UAT, jornadas E2E funcionais, Alpha/Beta |
| **Nível 4: Sistema** | **Engenharia de Sistemas (ISO 15288 / 25010)** | Validação | Caixa-Preta / Operacional | **Tier 3b** (Segundos–Minutos) | Recuperação, Segurança, Estresse, Performance/Carga, Implantação |

### Nível 1 / Tier 1: Teste de Unidade (`Código` $\leftrightarrow$ `Unidade`)
- **Escopo:** Funções isoladas, entidades de domínio puras, value objects e algoritmos matemáticos.
- **Invariantes de Execução:**
  - Orçamento de latência em microssegundos ($< 5\text{ms}$ por teste).
  - Estritamente **zero operações de I/O** (sem requisições de rede, leitura em disco ou conexões com banco).
  - Determinismo absoluto: entradas idênticas produzem saídas idênticas independente do relógio do sistema, SO ou ordem de execução.
- **Propósito:** Verificação caixa-branca de caminhos internos de controle, fluxos de dados, fronteiras locais, ramos de exceção e regras de negócio via TDD (Beck, 2002).

### Nível 2 / Tier 2: Teste de Integração (`Arquitetura do Software / Design` $\leftrightarrow$ `Integração`)
- **Escopo:** Interação entre módulos colaboradores, adaptadores de portas hexagonais (driver/driven), schemas de serialização, dicionários de tradução, índices de catálogo e mappers de armazenamento.
- **Invariantes de Execução:**
  - Orçamento de latência em milissegundos ($< 100\text{ms}$ por teste).
  - Verificação caixa-cinza de contratos nas costuras arquiteturais usando Fakes, Stubs ou doubles controlados em memória.
- **Estratégias Incrementais de Integração (Big-Bang Proibido):**
  - **Integração Bottom-Up:** Verifica módulos fundamentais de domínio e utilitários primeiro, montando para cima via test **Drivers**.
  - **Integração Top-Down:** Verifica orquestradores e casos de uso cedo usando **Stubs** ou **Fakes** nas portas de saída antes da existência dos adaptadores concretos.
  - **Integração Sandwich (Híbrida):** Combina verificações Top-Down de orquestração com validação Bottom-Up de adaptadores em torno das costuras centrais críticas.
  - **Smoke Testing Contínuo:** Executa verificação rápida de build e inicialização do caminho crítico a cada merge para interceptar regressões estruturais imediatamente.
  - **Proibição de Big-Bang:** Integrar múltiplos módulos não testados simultaneamente é proibido por destruir o isolamento de causa raiz entre interfaces.

### Nível 3 / Tier 3a: Teste de Validação (`Requisitos` $\leftrightarrow$ `Validação`)
- **Escopo:** Conformidade funcional do software montado frente aos requisitos formais **ISO/IEC/IEEE 29148** (`WHEN... THEN... AND`) e critérios de aceitação. Marca a transição de Boehm de Verificação (*"construir da forma correta"*) para Validação (*"construir o produto certo"*).
- **Invariantes & Artefatos:**
  - **Matriz de Rastreabilidade de Requisitos (RTM):** Liga cada requisito dos stakeholders e cenário de borda diretamente a casos de teste de validação executáveis.
  - **Testes de Aceitação & Jornadas E2E Funcionais (ATDD/BDD/UAT):** Execução estritamente caixa-preta via pontos de entrada públicos (DOM renderizado, eventos do usuário, endpoints REST/RPC) com sincronização orientada a eventos e **zero esperas arbitrárias (`sleep()`)**.
  - **Validação Alpha & Beta:** Ciclos controlados pré-lançamento (verificação Alpha interna em staging, validação Beta externa com coortes reais de usuários) antes da disponibilidade geral.

### Nível 4 / Tier 3b: Teste de Sistema (`Engenharia de Sistemas` $\leftrightarrow$ `Sistema`)
- **Escopo:** Validação ponta a ponta do software integrado ao ambiente operacional completo (nós computacionais, SO/containers, redes, bancos de dados, provedores de identidade) frente aos atributos não funcionais da **ISO/IEC 25010**.
- **Os 5 Subtipos Canônicos de Teste de Sistema (Pressman):**

| Subtipo de Teste de Sistema | Objetivo de Verificação Sistêmica | Referência Cruzada Arquitetural Canônica |
| :--- | :--- | :--- |
| **1. Teste de Recuperação (Recovery)** | Injeção forçada de falhas, resiliência a crash/restart, compensações de Sagas, replay de WAL ARIES e drenagem graciosa de `SIGTERM`. | [`distributed-resilience-patterns.md`](./distributed-resilience-patterns.md), [`database-internals-and-transaction-theory.md`](./database-internals-and-transaction-theory.md), [`containers-docker-and-cicd-infrastructure.md`](./containers-docker-and-cicd-infrastructure.md) |
| **2. Teste de Segurança (Security)** | Aplicação fail-closed de AuthZ (anti-BOLA/IDOR), bloqueio de egresso SSRF, controles OWASP ASVS, varredura Gitleaks, SAST/DAST e redação de PII. | [`security-network-and-data-protection.md`](./security-network-and-data-protection.md) |
| **3. Teste de Estresse (Stress)** | Sobrecarga sustentada acima da capacidade nominal, backpressure de filas limitadas, load shedding (`HTTP 429`), circuit breakers e limites retrógrados USL de Gunther. | [`scalability-and-high-throughput-architecture.md`](./scalability-and-high-throughput-architecture.md), [`computational-complexity-and-performance.md`](./computational-complexity-and-performance.md) |
| **4. Teste de Performance / Carga** | Percentis de latência de cauda ($\mathcal{P}_{95} / \mathcal{P}_{99}$), limites de vazão pela Lei de Little ($L = \lambda W$) e Core Web Vitals ($\mathcal{P}_{75}$ LCP, INP, CLS). | [`observability-and-evidence-based-decisions.md`](./observability-and-evidence-based-decisions.md), [`frontend-performance-and-web-vitals.md`](./frontend-performance-and-web-vitals.md) |
| **5. Teste de Implantação / Configuração** | Paridade em SO, navegadores e runtimes de container alvo, além de compatibilidade regressiva N-1 em rollouts Expand-and-Contract sob Blue-Green e Canary. | [`containers-docker-and-cicd-infrastructure.md`](./containers-docker-and-cicd-infrastructure.md) |

#### Subtaxonomia de Performance & Carga (Jiang & Hassan, 2015)

| Tipo de Teste de Carga | Perfil de Tráfego | Objetivo de Engenharia |
| :--- | :--- | :--- |
| **Teste de Carga (Load)** | Tráfego nominal e de pico projetado em produção | Verificar latência de cauda $\mathcal{P}_{95}/\mathcal{P}_{99}$, vazão pela Lei de Little ($L = \lambda W$) e Core Web Vitals ($\mathcal{P}_{75}$ LCP/INP/CLS) dentro dos SLOs. |
| **Teste de Estresse (Stress)** | Sobrecarga sustentada acima da capacidade nominal até o ponto de ruptura | Verificar filas limitadas, load shedding (`HTTP 429`), circuit breakers e limites retrógrados de degradação USL de Gunther ($\kappa$). |
| **Teste de Pico (Spike)** | Rajadas abruptas em degrau ($3\times$–$10\times$ da taxa nominal $\lambda$ em segundos) | Verificar rampa de autoscaling, isolamento de pool de conexões e resiliência de rate limiters sem falhas em cascata. |
| **Teste de Resistência (Soak / Endurance)** | Carga constante prolongada (horas a dias) | Expor defeitos acumulados no tempo como vazamentos de heap/GPU, descritores de arquivo abertos, exaustão de pool e deriva de WAL/compactação. |

---

## 3. Técnicas Formais de Projeto de Testes (Myers & ISO/IEC/IEEE 29119-4)

Os casos de teste nos quatro níveis da espiral são derivados sistematicamente por técnicas caixa-branca e caixa-preta de **Myers (2011)** e da norma **ISO/IEC/IEEE 29119-4**, evitando exemplos ad-hoc:

| Paradigma | Técnica | Mecanismo | Nível(is) Primário(s) na Espiral |
| :--- | :--- | :--- | :--- |
| **Caixa-Branca (Estrutural)** | **Cobertura de Instrução, Ramo & Condição/MC-DC** | Exercita cada instrução executável, desfecho de decisão e condição booleana independente que governa o fluxo de controle. | Nível 1 (Unidade) |
| **Caixa-Branca (Estrutural)** | **Teste de Caminho Básico (Basis Path)** | Deriva caminhos de execução linearmente independentes limitados pela complexidade ciclomática de McCabe e teto cognitivo ($\le 15$). | Nível 1 (Unidade) / Nível 2 (Integração) |
| **Caixa-Preta (Especificação)** | **Particionamento de Equivalência (EP)** | Divide domínios de entrada/saída em classes válidas e inválidas para que um representante comprove o comportamento da classe. | Nível 1 (Unidade) / Nível 3 (Validação) |
| **Caixa-Preta (Especificação)** | **Análise de Valor Limite (BVA)** | Foca nos extremos imediatamente abaixo, exatamente sobre e acima das fronteiras (`min - 1`, `min`, `max`, `max + 1`), onde defeitos *off-by-one* se concentram. | Nível 1 (Unidade) / Nível 3 (Validação) |
| **Caixa-Preta (Especificação)** | **Tabela de Decisão** | Mapeia regras de negócio combinatórias complexas e políticas multicondição para ações determinísticas. | Nível 2 (Integração) / Nível 3 (Validação) |
| **Caixa-Preta (Especificação)** | **Teste de Transição de Estados** | Verifica transições válidas, pré-condições e rejeições de transições inválidas em Máquinas de Estado Finito (Sagas, fluxos de Auth, estados de UI). | Nível 2 (Integração) / Nível 3 (Validação) |

---

## 4. Disciplinas Transversais & Especializadas de Verificação

Além dos quatro níveis verticais da espiral, quatro disciplinas transversais reforçam a eficácia das asserções, a evolução de interfaces e a inclusão de usuários:

| Disciplina | Nível / Portão Primário | Objetivo de Verificação |
| :--- | :--- | :--- |
| **Teste de Regressão (Regression)** | Todos os Níveis / Anel 1–2 CI | Reexecuta suítes automatizadas de unidade, integração e validação a cada commit para comprovar persistência de correções e preservação comportamental em refatorações. |
| **Teste de Contrato Orientado ao Consumidor (Robinson, 2006)** | Nível 2 (Integração) | Valida compatibilidade de esquemas de API e eventos entre produtores e consumidores independentes sem implantar a malha distribuída completa. |
| **Teste de Mutação (Jia & Harman, 2011)** | Nível 1 (Unidade) | Injeta falhas sintáticas sistemáticas (mutantes: condicionais alterados, desvios off-by-one em bordas, chamadas removidas) e mede o mutation score ($\text{mortos} / \text{mutantes não equivalentes}$) além da cobertura de linhas. |
| **Acessibilidade (WCAG 2.2) & Usabilidade** | Nível 3 (Validação) | Executa checagens automatizadas e manuais de navegação por teclado, estrutura ARIA semântica, razões de contraste, `prefers-reduced-motion` e ergonomia cognitiva sob W3C WCAG 2.2 Nível AA. |

---

## 5. Taxonomia de Test Doubles (Gerard Meszaros & Martin Fowler)

Ao testar entre fronteiras de módulos, o desacoplamento de dependências requer o uso disciplinado de **Test Doubles**. Seguindo Gerard Meszaros (*xUnit Test Patterns: Refactoring Test Code*, 2007) e Martin Fowler (*Mocks Aren't Stubs*, 2007), distinguimos cinco tipos:

| Tipo de Double | Definição | Caso de Uso Principal |
|---|---|---|
| **Dummy** | Objetos repassados como argumento mas nunca realmente chamados ou lidos. | Preencher listas de parâmetros exigidas por construtores ou métodos. |
| **Stub** | Objetos que fornecem respostas pré-configuradas a chamadas realizadas durante o teste. | Simular consultas externas, leitores de configuração ou serviços somente-leitura. |
| **Spy** | Stubs que também registram metadados das chamadas (argumentos, contagem de invocações, ordem). | Afirmar que uma notificação ou evento externo foi disparado com os parâmetros corretos. |
| **Mock** | Objetos pré-programados com expectativas explícitas; qualquer desvio na sequência ou argumentos falha o teste. | Verificar protocolos estritos de interação e transições de máquinas de estado. |
| **Fake** | Implementações funcionais com atalhos inadequados para produção (ex.: repositório em array na memória em vez de SQL). | Testes de integração rápidos de fluxos de negócio sem infraestrutura pesada. |

### As Duas Regras de Ouro dos Test Doubles

1. **Nunca mocke o que você não possui:**
   Mockar SDKs de terceiros ou drivers externos acopla os testes a detalhes de implementação que podem divergir da realidade. Em vez disso, encapsule dependências externas em **Portas Hexagonais** e mocke apenas o seu contrato de porta interno.
2. **Prefira Fakes e Stubs em vez de Mocks:**
   O excesso de mocks verifica *como* o código opera internamente em vez de *o que* ele produz, gerando testes frágeis que quebram diante de refatorações internas legítimas.

---

## 6. Ratchets de Qualidade & Anti-Padrões Proibidos

Para evitar que a disciplina de testes sofra degradação ao longo do tempo, o repositório impõe três ratchets de qualidade:

### 6.1 Ratchet de Piso de Cobertura Unidirecional
A cobertura de testes só pode se mover para cima. Se uma melhoria arquitetural aumentar a cobertura de $80\%$ para $85\%$, esse índice passa a ser o novo piso permanente. Qualquer commit subsequente que rebaixe a cobertura reprova o pipeline de CI.

### 6.2 TDD como Vetor de Design
Seguindo Kent Beck (2002), escrever o teste com falha antes da implementação (*Red $\to$ Green $\to$ Refactor*) força o design de interfaces limpas e desacopladas. Um código difícil de testar isoladamente indica acoplamento excessivo ou violação do Princípio da Responsabilidade Única (SRP).

### 6.3 Tolerância Zero a Testes Instáveis (Flaky Tests)
Um teste intermitente é pior do que a ausência de testes. A instabilidade mina a confiança da equipe no CI. Testes instáveis devem ser imediatamente postos em quarentena, diagnosticados pela raiz e corrigidos.

### 6.4 Anti-Padrões Proibidos
- **Integração Big-Bang:** Integrar múltiplos componentes não testados simultaneamente, ocultando a localização de defeitos entre costuras de subsistemas.
- **Pirâmide Invertida / Cone de Sorvete:** Empurrar combinatória pura de domínio para testes lentos de navegador no Nível 3 em vez de cobri-la exaustivamente no Nível 1 (Unidade).
- **Mock de Internals de Terceiros Não Possuídos:** Mockar SDKs externos ou drivers de banco diretamente em vez de encapsulá-los atrás de Portas Hexagonais próprias.
- **Sincronização Arbitrária com `sleep()`:** Depender de atrasos fixos em vez de asserções determinísticas orientadas a eventos e locators com espera automática.
- **Requisitos Sem Rastreabilidade:** Entregar funcionalidades sem vínculo na RTM entre requisitos ISO/IEC/IEEE 29148 e casos executáveis de Validação (Nível 3).

---

## 7. Integração com Pipelines Automatizados

A execução dos testes ocorre em etapas progressivas alinhadas aos **Três Anéis Concêntricos de Qualidade** ([`gitflow-and-branching-strategy.md`](./gitflow-and-branching-strategy.md)):

```bash
# 1. Verificação Unitária Nível 1 (Anel 1 Pre-Commit & Ciclo TDD, < 5s)
npm run test:unit

# 2. Verificação de Integração Nível 2 (Contratos, Schemas & Portas)
npm run test:integration

# 3. Portão Automatizado Completo (Anel 2 CI: Unidade + Integração + Validação)
npm test
```

- **Anel 1 (Pre-Commit Local, $< 5\text{s}$):** Executa testes de Unidade (Nível 1) junto a varredura de segredos Gitleaks no staging, formatação/lint e typecheck estático.
- **Anel 2 (Portão Estéril de PR no CI):** Executa a suíte completa de Nível 1 (Unidade), Nível 2 (Integração), Nível 3 (Validação: aceitação/E2E funcional), teto de complexidade cognitiva ($\le 15$) e verificações SAST.
- **Anel 3 (Staging & Promoção CD em Produção):** Executa testes de Sistema (Nível 4: Recuperação, Segurança/DAST, Carga/Estresse/Pico/Soak, paridade de implantação) e portões automatizados de divergência estatística em Canary ($\alpha = 0.01$).

---

## 8. Referências Acadêmicas & Primárias

- **Beck, K. (2002).** *Test-Driven Development: By Example*. Addison-Wesley Professional. ISBN: `978-0321146533`.
- **Boehm, B. W. (1981).** *Software Engineering Economics*. Prentice-Hall. ISBN: `978-0138221225`.
- **Cohn, M. (2009).** *Succeeding with Agile: Software Development Using Scrum*. Addison-Wesley Professional. ISBN: `978-0321579362`.
- **Fowler, M. (2007, 2012).** *Mocks Aren't Stubs* & *The Practical Test Pyramid*. [martinfowler.com/bliki/TestPyramid.html](https://martinfowler.com/bliki/TestPyramid.html).
- **ISO/IEC/IEEE 29119 (2021–2022).** *Software and systems engineering — Software testing* (Part 1: General concepts `29119-1:2022`, DOI: `10.1109/IEEESTD.2022.9698145`, [ISO 81291](https://www.iso.org/standard/81291.html); Part 2: Test processes `29119-2:2021`; Part 4: Test techniques `29119-4:2021`).
- **Jia, Y., & Harman, M. (2011).** *An Analysis and Survey of the Development of Mutation Testing*. IEEE Transactions on Software Engineering, 37(5), 649–678. DOI: `10.1109/TSE.2010.62`.
- **Jiang, Z. M., & Hassan, A. E. (2015).** *A Survey on Load Testing of Large-Scale Software Systems*. IEEE Transactions on Software Engineering, 41(11), 1091–1118. DOI: `10.1109/TSE.2015.2445340`.
- **Meszaros, G. (2007).** *xUnit Test Patterns: Refactoring Test Code*. Addison-Wesley. ISBN: `978-0131495050`.
- **Myers, G. J., Sandler, C., & Badgett, T. (2011).** *The Art of Software Testing* (3rd ed.). Wiley. ISBN: `978-1118031964`.
- **Pressman, R. S., & Maxim, B. R. (2020).** *Software Engineering: A Practitioner's Approach* (9th ed.). McGraw-Hill Education. ISBN: `978-1259872976`.
- **Robinson, I. (2006).** *Consumer-Driven Contracts: A Service Evolution Pattern*. [martinfowler.com/articles/consumerDrivenContracts/](https://martinfowler.com/articles/consumerDrivenContracts/).
- **W3C (2023).** *Web Content Accessibility Guidelines (WCAG) 2.2*. W3C Recommendation. [w3.org/TR/WCAG22/](https://www.w3.org/TR/WCAG22/).
