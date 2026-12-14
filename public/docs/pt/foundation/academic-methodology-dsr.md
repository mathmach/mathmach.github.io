# Metodologia Científica: Design Science Research (DSR)

Este documento estabelece o arcabouço epistemológico e metodológico para o projeto, implementação e avaliação de artefatos computacionais na pesquisa em engenharia de software.

---

## 1. O Modelo de Design Science Research (DSR)

Na pesquisa em Sistemas de Informação (SI) e Engenharia de Software, a linha comportamental busca explicar ou prever fenômenos humanos e organizacionais, enquanto a linha de **Design Science Research (DSR)** busca expandir capacidades humanas e organizacionais por meio da criação e avaliação empírica de **artefatos computacionais** (Hevner, March, Park, & Ram, 2004).

Este repositório estrutura o trabalho de pesquisa sobre o modelo de processo em seis estágios formalizado por Peffers, Tuunanen, Rothenberger e Chatterjee (2007):

```
┌────────────────────────┐   ┌────────────────────────┐   ┌────────────────────────┐
│ 1. Identif. Problema   │──►│ 2. Objetivos Solução   │──►│ 3. Design & Desenv.    │
│ - Definir problema real│   │ - Req. qualitativos    │   │ - Arquitetura conceit. │
│ - Lacuna estado arte   │   │ - Metas quantitativas  │   │ - Modelagem DDD & GoF  │
│ - Justificar relevância│   │ - Limites de escopo    │   │ - Construir artefato   │
└────────────────────────┘   └────────────────────────┘   └───────────┬────────────┘
                                                                      │
┌────────────────────────┐   ┌────────────────────────┐   ┌───────────▼────────────┐
│ 6. Comunicação         │◄──│ 5. Avaliação           │◄──│ 4. Demonstração        │
│ - Monografia acadêmica │   │ - Métricas performance │   │ - Prova de Conceito    │
│ - Código open-source   │   │ - Suítes automatizadas │   │ - Cenário alvo         │
│ - Artigo científico    │   │ - Verif. invariantes   │   │ - Execução controlada  │
└────────────────────────┘   └────────────────────────┘   └────────────────────────┘
```

---

## 2. As Sete Diretrizes de Hevner et al. (2004)

A execução de artefatos DSR segue sete diretrizes centrais:

1. **Design como um Artefato:**  
   A pesquisa deve produzir um artefato computacional viável: construtos (linguagem ubíqua, tipos nominais), modelos (diagramas arquiteturais, esquemas de domínio), métodos (algoritmos, invariantes) ou instanciações (código executável de PoC).

2. **Relevância do Problema:**  
   O artefato deve endereçar um problema técnico ou organizacional verificável ainda não resolvido satisfatoriamente por abordagens existentes.

3. **Avaliação do Design:**  
   Utilidade, qualidade e eficácia do artefato devem ser demonstradas por métodos empíricos de avaliação (suítes de testes automatizados, catracas de complexidade estática, medições de benchmark, verificação formal de invariantes).

4. **Contribuições da Pesquisa:**  
   A pesquisa deve fornecer contribuições verificáveis na área do artefato projetado, nos fundamentos da engenharia de software ou nas metodologias aplicadas de design.

5. **Rigor na Pesquisa:**  
   Construção e avaliação apoiam-se em formalismos matemáticos, padrões consolidados de engenharia de software (Clean Architecture, DDD, GoF) e teoria de sistemas.

6. **Design como Processo de Busca:**  
   Descobrir um design eficaz é um processo heurístico iterativo de avaliação de alternativas, quantificação de trade-offs e convergência para arquiteturas defensáveis.

7. **Comunicação da Pesquisa:**  
   Os resultados devem ser comunicados com clareza tanto a audiências acadêmicas (fundamentação epistemológica, evidência reprodutível) quanto a profissionais da indústria (contratos de implementação, restrições operacionais).

---

## 3. Integridade Científica, Reprodutibilidade & Uso de IA na DSR

Quando assistentes de IA generativa ou agentes automatizados participam da construção de artefatos, benchmarks ou síntese bibliográfica, a pesquisa permanece subordinada à governança científica formal ([`../architecture/agentic-engineering-and-adr-governance.md`](../architecture/agentic-engineering-and-adr-governance.md)):

1. **Autoria Humana & Responsabilidade Exclusiva (COPE, 2023; ACM, 2023):** Modelos generativos não podem constar como autores. Pesquisadores humanos respondem integralmente pela exatidão matemática, validade experimental, originalidade e conformidade ética.
2. **Declaração Obrigatória de Ferramentas (IEEE PSPB §8.2.1.B.10; ACM, 2023):** Monografias, artigos e relatórios técnicos devem identificar o sistema de IA empregado, descrever o escopo de uso (estruturação de código, refatoração, scripts de benchmark ou edição) e especificar as verificações humanas aplicadas.
3. **Confidencialidade em Revisão por Pares (IEEE PSPB §8.2.1.C):** Revisores e pesquisadores não devem enviar manuscritos inéditos, pareceres ou dados restritos para serviços públicos de modelos externos.
4. **Conferência em Fontes Primárias:** Toda referência deve ser verificada diretamente em registros primários de publicadores (DOI, ISBN, Crossref, IEEE Xplore, ACM DL, catálogo ISO); citações geradas sem conferência configuram defeito de integridade.
5. **Reprodutibilidade & Rastreabilidade de Busca de Design:** Prototipagem exploratória assistida por modelos deve ficar isolada de ambientes fixados de avaliação (dependências travadas, sementes determinísticas, execuções automatizadas de testes). Decisões iterativas da Diretriz 6 (*Design como Processo de Busca*) são registradas em Architectural Decision Records (ADRs) imutáveis apoiados em matrizes Pugh/ATAM.

---

## 4. Referências Acadêmicas & Primárias

- **ACM (2023).** *ACM Policy on Authorship*. Association for Computing Machinery. [acm.org/publications/policies/policy-on-authorship](https://www.acm.org/publications/policies/policy-on-authorship).
- **COPE (2023).** *COPE Position Statement: Authorship and AI Tools*. Committee on Publication Ethics. [publicationethics.org/cope-position-statements/ai-author](https://publicationethics.org/cope-position-statements/ai-author).
- **Hevner, A. R., March, S. T., Park, J., & Ram, S. (2004).** *Design Science in Information Systems Research*. MIS Quarterly, 28(1), 75–105. DOI: `10.2307/25148625`.
- **IEEE (2023).** *IEEE Publication Services and Products Board (PSPB) Operations Manual, Sections 8.2.1.B.10 & 8.2.1.C (Guidelines for Artificial Intelligence-Generated Content)*. [journals.ieeeauthorcenter.ieee.org](https://journals.ieeeauthorcenter.ieee.org/become-an-ieee-journal-author/publishing-ethics/guidelines-and-policies/submission-and-peer-review-policies/).
- **Peffers, K., Tuunanen, T., Rothenberger, M. A., & Chatterjee, S. (2007).** *A Design Science Research Methodology for Information Systems Research*. Journal of Management Information Systems, 24(3), 45–77. DOI: `10.2753/MIS0742-1222240302`.
