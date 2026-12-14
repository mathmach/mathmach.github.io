# Engenharia de Software Assistida por IA, Governança por ADRs & Rigor Científico

## Oráculos Determinísticos de Verificação, Architectural Decision Records (Nygard / MADR / ISO 42010), Controles Empíricos & Proveniência Acadêmica

Este documento especifica os controles de engenharia, governança de decisões e requisitos de proveniência acadêmica para repositórios desenvolvidos com auxílio de inteligência artificial generativa. A abordagem combina síntese estocástica com oráculos determinísticos de verificação, Architectural Decision Records (ADRs) imutáveis e normas formais de autoria científica.

---

## 1. Controle Sociotécnico da Síntese Estocástica de Código

Estudos empíricos de segurança em engenharia de software estabelecem dois riscos centrais em código produzido por Modelos de Linguagem de Grande Porte (LLMs):

1. **Prevalência de Defeitos e Vulnerabilidades:** Pearce et al. (2022) identificaram que aproximadamente $40\%$ das sugestões de código geradas em cenários críticos de CWE continham vulnerabilidades exploráveis (como injeção SQL, path traversal e credenciais fixas em código).
2. **Viés de Falsa Confiança:** Perry et al. (2023) observaram em estudos controlados que desenvolvedores assistidos por modelos de IA produziram código significativamente menos seguro enquanto reportavam maior confiança na segurança das implementações.
3. **Modos Duais de Interação:** Barke, James e Polikarpova (2023) classificaram a interação de programadores com modelos geradores de código em dois modos distintos: **aceleração** (completar rapidamente estruturas conhecidas) e **exploração** (investigar APIs ou alternativas de design desconhecidas).

Saídas generativas não verificadas mapeiam diretamente para a **Cadeia de Confiabilidade de Avizienis** ([`../foundation/systems-engineering-and-dependability.md`](../foundation/systems-engineering-and-dependability.md)): uma alucinação plausível ou omissão de validação de borda entra no código como **Defeito (Fault)**, ativa-se em execução como **Erro (Error)** de estado interno e propaga-se pelas interfaces como **Falha (Failure)** observável. Sob a Teoria Geral dos Sistemas ([`../foundation/systems-theory-and-pillars.md`](../foundation/systems-theory-and-pillars.md)), barreiras automatizadas de verificação injetam **neguentropia** nesse ciclo estocástico:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    Especificação, Restrições & ADRs                     │
│      (Requisitos ISO 29148, Regras de Domínio, Contratos AST Atuais)    │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Síntese Estocástica (Humano + LLM)                   │
│        Aceleração (Padrões Conhecidos) / Exploração (Alternativas)      │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   Oráculos Determinísticos de Verificação               │
│  1. Aterramento em AST/Símbolos 4. Complexidade (<= 15) & Tetos Clones  │
│  2. Compilador & Schemas        5. SAST, Gitleaks & OWASP ASVS          │
│  3. Testes Espiral de Pressman  6. Superfícies Órfãs & Diff (<= 400 LOC)│
└────────────────────┬──────────────────────────────────┬─────────────────┘
                     │ Falha (Diagnóstico Objetivo)     │ Portões Aprovados
                     └──────────────┐                   ▼
                                    │     ┌───────────────────────────────┐
                                    │     │ Revisão Humana & Responsabil. │
                                    │     │  (Aprovação, ADR, Merge)      │
                                    │     └───────────────────────────────┘
                                    │
                                    └───► Rejeitar / Refinar Síntese
```

---

## 2. Oráculos Determinísticos de Verificação & Controles Operacionais

Ferramentas generativas atuam estritamente como proponentes sem privilégios. Nenhum código gerado entra nas branches principais sem aprovação em seis camadas determinísticas:

| Camada de Controle | Mecanismo de Verificação | Classe de Defeito Neutralizada | Referência Cruzada Canônica |
| :--- | :--- | :--- | :--- |
| **1. Aterramento AST & Símbolos** | Inspeção direta de declarações, tipos de parâmetros, exportações e chamadas antes da edição. | APIs inventadas, assinaturas incorretas, renomeações parciais com chamadores residuais. | Ferramentas AST `ck-*` |
| **2. Tipagem Estática & Schemas** | Compilação estrita combinada com validação de borda fail-closed (`Zod` / JSON Schema). | Dívida de fallbacks ocultos, payloads não tipados, coerções implícitas. | [`engineering-quality-and-invariants.md`](./engineering-quality-and-invariants.md) |
| **3. Testes Automatizados Multinível** | TDD e suítes da espiral de 4 níveis de Pressman (Unidade, Integração, Validação, Sistema). | Regressões lógicas, deriva de contrato, requisitos não verificados. | [`automated-testing-strategy.md`](./automated-testing-strategy.md) |
| **4. Portões Estruturais & Complexidade** | Teto de complexidade cognitiva ($\le 15$), zero clones Tipo-1/Tipo-2, scanners de código morto. | Funções monolíticas geradas, duplicação de regras de negócio, exports órfãos. | [`engineering-quality-and-invariants.md`](./engineering-quality-and-invariants.md) |
| **5. Segurança & Varredura de Segredos** | SAST, `gitleaks` no histórico completo, controles OWASP ASVS, autorização fail-closed. | Padrões CWE identificados por Pearce (2022) e Perry (2023), vazamento de tokens. | [`security-network-and-data-protection.md`](./security-network-and-data-protection.md) |
| **6. Diffs Limitados & Revisão Humana** | PRs com teto de $\le 400\text{ LOC}$, entrega completa sem placeholders, auditoria do revisor. | Lotes extensos não revisados, stubs truncados (`TODO`), diluição de responsabilidade. | [`gitflow-and-branching-strategy.md`](./gitflow-and-branching-strategy.md) |

---

## 3. Architectural Decision Records (ADRs) & Análise Formal de Trade-Offs

Com base na norma **ISO/IEC/IEEE 42010:2022** (racional arquitetural), **Tyree & Akerman (2005)**, **Nygard (2011)**, **MADR (Kopp, Armbruster, & Zimmermann, 2018)** e **ATAM (Kazman, Klein, & Clements, 2000)**, decisões estruturais relevantes exigem **Architectural Decision Records** versionados (`docs/adr/NNNN-titulo-curto.md`).

### 3.1 ADRs como Memória Persistente Entre Sessões
Sessões sem estado de agentes de IA e trocas de equipe perdem contexto informal. Sem ADRs versionados, sessões posteriores propõem repetidamente bibliotecas já descartadas, bancos incompatíveis ou atalhos entre camadas. ADRs versionados vinculam engenheiros e assistentes de código às restrições, critérios e trade-offs aceitos ao longo do ciclo de vida.

### 3.2 Ciclo de Vida Imutável Append-Only
ADRs aceitos são registros históricos imutáveis. Quando telemetria empírica, limites de escala ou requisitos de negócio invalidam uma decisão anterior, não se reescreve o arquivo passado; acrescenta-se um novo ADR numerado (`Superseded by ADR-XXXX`):

```
  [ Proposed ] ──► [ Accepted ] ──► [ Deprecated ]
       │                 │
       │                 └──► [ Superseded by ADR-XXXX ]
       ▼
  [ Rejected ]
```

### 3.3 Esquema Canônico MADR / Nygard

| Campo do ADR | Conteúdo Obrigatório | Método / Norma de Engenharia |
| :--- | :--- | :--- |
| **Título & ID** | Número sequencial e sintagma nominal conciso (`ADR-0014: Transactional Outbox para Eventos de Faturamento`). | Nygard (2011) |
| **Status & Data** | Estado no ciclo (`Proposed`, `Accepted`, `Rejected`, `Deprecated`, `Superseded by ADR-YYYY`) e data ISO-8601. | Nygard (2011) / MADR |
| **Contexto & Motivadores Empíricos** | Restrições técnicas, gargalos medidos (latência $\mathcal{P}_{99}$, fila via Lei de Little, contagem de falhas) e requisitos de negócio. | ISO/IEC/IEEE 42010:2022 |
| **Critérios de Decisão (Atributos de Qualidade)** | Atributos **ISO/IEC 25010** explícitos e pontos de sensibilidade ou trade-off do **ATAM**. | Kazman et al. (2000, ATAM) |
| **Opções Consideradas** | Mínimo de duas alternativas viáveis avaliadas quantitativamente via **Matriz de Pugh Ponderada** e **Fronteira de Pareto**. | [`../foundation/systems-engineering-and-dependability.md`](../foundation/systems-engineering-and-dependability.md) |
| **Opção Escolhida & Justificativa** | Arquitetura selecionada, regras concretas de fronteira e contratos de interface que sustentam o trade-off. | Tyree & Akerman (2005) |
| **Consequências & Plano de Rollback** | Garantias positivas, custo operacional, compatibilidade N-1 na migração e caminho explícito de reversão. | MADR (Kopp et al., 2018) |
| **Evidência de Verificação** | Testes executáveis, benchmarks, limiares de divergência em canary ou portões estáticos que comprovam conformidade. | [`observability-and-evidence-based-decisions.md`](./observability-and-evidence-based-decisions.md) |

### 3.4 Critérios Obrigatórios de Gatilho para ADRs
Registre um ADR sempre que uma mudança introduzir:
1. Nova dependência externa, motor de banco de dados, camada de cache, broker de mensageria ou protocolo de comunicação.
2. Alteração em fronteiras de camadas, portas hexagonais ou contratos de versionamento de API pública.
3. Modificação em perímetros de autenticação, autorização, criptografia ou confiança de rede.
4. Trade-off entre consistência, disponibilidade ou latência sob CAP/PACELC ou limites de escalabilidade USL.
5. Reversão ou substituição intencional de um ADR aceito anteriormente.

---

## 4. Integração à Pesquisa Acadêmica & Proveniência Epistêmica

Quando ferramentas de IA generativa apoiam monografias, benchmarks ou artefatos de **Design Science Research (DSR)** ([`../foundation/academic-methodology-dsr.md`](../foundation/academic-methodology-dsr.md)), o processo deve observar normas formais de integridade científica:

1. **Autoria Humana & Responsabilidade Exclusiva (COPE, 2023; ACM, 2023):** Modelos generativos e agentes automatizados não podem figurar como coautores por não possuírem responsabilidade legal, ética ou científica. Pesquisadores humanos respondem integralmente pela validade, originalidade e exatidão do trabalho.
2. **Declaração Obrigatória de Uso (IEEE PSPB §8.2.1.B.10; ACM, 2023):** Artigos, dissertações e relatórios técnicos devem declarar nome/versão do modelo, escopo de uso (estruturação de código, refatoração, scripts estatísticos ou revisão textual) e os procedimentos humanos de verificação em Métodos ou Agradecimentos.
3. **Confidencialidade em Revisão por Pares (IEEE PSPB §8.2.1.C):** Avaliadores e pesquisadores não devem submeter manuscritos inéditos, pareceres sob sigilo ou conjuntos de dados restritos a endpoints públicos de modelos de terceiros.
4. **Verificação em Fontes Primárias:** Modelos generativos frequentemente fabricam DOIs, ISBNs ou atribuições plausíveis. Toda referência em documentação científica deve ser conferida diretamente em registros primários (DOI, Crossref, IEEE Xplore, ACM DL, catálogo ISO) antes da publicação.
5. **Reprodutibilidade Experimental Determinística:** Prototipagem exploratória com LLMs deve permanecer isolada das execuções formais de avaliação. Experimentos publicados exigem toolchains fixadas, lockfiles, sementes aleatórias determinísticas, scripts versionados e ADRs imutáveis registrando as iterações da Diretriz 6 de Hevner (*Design como Processo de Busca*).

---

## 5. Invariantes Obrigatórios, Tom Documental & Anti-Padrões Proibidos

### Invariantes Obrigatórios de Engenharia
1. **Aceitação Apenas Após Verificação:** Todo diff assistido por IA passa por inspeção AST de símbolos, tipagem estática, tetos de complexidade, varredura de segurança e testes automatizados antes da revisão.
2. **Decisões Arquiteturais Rastreáveis:** Alterações estruturais relevantes possuem ADR imutável ligando motivadores, trade-offs Pugh/ATAM e critérios de verificação.
3. **Atribuição Acadêmica Aterrada:** Toda citação aponta para fonte primária verificada, e artefatos científicos declaram o uso de IA conforme COPE, ACM e IEEE.
4. **Invariante de Tom Documental & Prosa Técnica:** Especificações técnicas e documentos arquiteturais utilizam prosa objetiva e concisa no padrão IEEE/ACM/RFC. Emojis decorativos em títulos, adjetivos promocionais inflados, antíteses retóricas, travessões excessivos na prosa e afirmações sem evidência são excluídos por prejudicarem a clareza técnica e a credibilidade da engenharia.

### Anti-Padrões Proibidos
- **Aceitação Não Verificada de Código:** Integrar funções geradas sem confirmar símbolos referenciados, caminhos de erro ou cobertura de testes.
- **Deriva Arquitetural Silenciosa:** Introduzir frameworks, filas ou acoplamentos entre sessões sem ADR registrado, gerando reversões recorrentes.
- **Citações Fabricadas ou Não Conferidas:** Copiar títulos, anos, DOIs ou trechos gerados por modelos sem conferência na fonte primária.
- **Exposição de Manuscritos Confidenciais:** Inserir textos sob revisão por pares ou dados proprietários em interfaces públicas não autorizadas.
- **Prosa Inflada em Documentação Técnica:** Substituir métricas, invariantes e limites formais por adjetivos vagos ou frases genéricas de preenchimento.

---

## 6. Referências Acadêmicas & Primárias

- **ACM (2023).** *ACM Policy on Authorship*. Association for Computing Machinery. [acm.org/publications/policies/policy-on-authorship](https://www.acm.org/publications/policies/policy-on-authorship).
- **Barke, S., James, M. B., & Polikarpova, N. (2023).** *Grounded Copilot: How Programmers Interact with Code-Generating Models*. Proceedings of the ACM on Programming Languages, 7(OOPSLA1). DOI: `10.1145/3586030`.
- **COPE (2023).** *COPE Position Statement: Authorship and AI Tools*. Committee on Publication Ethics. [publicationethics.org/cope-position-statements/ai-author](https://publicationethics.org/cope-position-statements/ai-author).
- **IEEE (2023).** *IEEE Publication Services and Products Board (PSPB) Operations Manual, Sections 8.2.1.B.10 & 8.2.1.C (Guidelines for Artificial Intelligence-Generated Content)*. [journals.ieeeauthorcenter.ieee.org](https://journals.ieeeauthorcenter.ieee.org/become-an-ieee-journal-author/publishing-ethics/guidelines-and-policies/submission-and-peer-review-policies/).
- **ISO/IEC/IEEE 42010:2022.** *Software, systems and enterprise — Architecture description*. DOI: `10.1109/IEEESTD.2022.9938446`. [iso.org/standard/74378.html](https://www.iso.org/standard/74378.html).
- **Kazman, R., Klein, M., & Clements, P. (2000).** *ATAM: Method for Architecture Evaluation*. Software Engineering Institute, Carnegie Mellon University, Technical Report `CMU/SEI-2000-TR-004`. [sei.cmu.edu/library/atam-method-for-architecture-evaluation](https://www.sei.cmu.edu/library/atam-method-for-architecture-evaluation/).
- **Kopp, O., Armbruster, A., & Zimmermann, O. (2018).** *Markdown Architectural Decision Records: Format and Tool Support (MADR)*. Proceedings of the 10th Central European Workshop on Services and their Composition (ZEUS 2018), CEUR-WS Vol-2072, pp. 55–62. [ceur-ws.org/Vol-2072/paper9.pdf](https://ceur-ws.org/Vol-2072/paper9.pdf).
- **Nygard, M. (2011).** *Documenting Architecture Decisions*. Cognitect Technical Artifacts. [cognitect.com/blog/2011/11/15/documenting-architecture-decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).
- **Pearce, H., Ahmad, B., Tan, B., Dolan-Gavitt, B., & Karri, R. (2022).** *Asleep at the Keyboard? Assessing the Security of GitHub Copilot's Code Contributions*. IEEE Symposium on Security and Privacy (S&P). DOI: `10.1109/SP46214.2022.9833571`.
- **Perry, N., Srivastava, M., Kumar, D., & Boneh, D. (2023).** *Do Users Write More Insecure Code with AI Assistants?*. Proceedings of the 2023 ACM SIGSAC Conference on Computer and Communications Security (CCS '23). DOI: `10.1145/3576915.3623157`.
- **Tyree, J., & Akerman, A. (2005).** *Architecture Decisions: Demystifying Architecture*. IEEE Software, 22(2), 19–27. DOI: `10.1109/MS.2005.27`.
