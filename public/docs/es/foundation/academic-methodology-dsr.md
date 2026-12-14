# Metodología Científica: Design Science Research (DSR)

Este documento establece el marco epistemológico y metodológico para diseñar, implementar y evaluar artefactos computacionales en la investigación de ingeniería de software.

---

## 1. El Modelo de Design Science Research (DSR)

En la investigación de Sistemas de Información (SI) e Ingeniería de Software, el enfoque conductual busca explicar o predecir fenómenos humanos y organizacionales, mientras que **Design Science Research (DSR)** amplía capacidades humanas y organizacionales mediante la creación y evaluación empírica de **artefactos computacionales** (Hevner, March, Park, & Ram, 2004).

Este repositorio estructura el trabajo de investigación sobre el modelo de proceso de seis etapas formalizado por Peffers, Tuunanen, Rothenberger y Chatterjee (2007):

```
┌────────────────────────┐   ┌────────────────────────┐   ┌────────────────────────┐
│ 1. Identif. Problema   │──►│ 2. Objetivos Solución  │──►│ 3. Diseño & Desarr.    │
│ - Definir problema real│   │ - Req. cualitativos    │   │ - Arquitectura concept.│
│ - Brecha estado arte   │   │ - Metas cuantitativas  │   │ - Modelado DDD & GoF   │
│ - Justificar relevancia│   │ - Límites de alcance   │   │ - Construir artefacto  │
└────────────────────────┘   └────────────────────────┘   └───────────┬────────────┘
                                                                      │
┌────────────────────────┐   ┌────────────────────────┐   ┌───────────▼────────────┐
│ 6. Comunicación        │◄──│ 5. Evaluación          │◄──│ 4. Demostración        │
│ - Monografía académica │   │ - Métricas rendimiento │   │ - Prueba de Concepto   │
│ - Código open-source   │   │ - Suites automatizadas │   │ - Escenario objetivo   │
│ - Artículo científico  │   │ - Verif. invariantes   │   │ - Ejecución controlada │
└────────────────────────┘   └────────────────────────┘   └────────────────────────┘
```

---

## 2. Las Siete Directrices de Hevner et al. (2004)

La ejecución de artefactos DSR sigue siete directrices centrales:

1. **Diseño como un Artefacto:**  
   La investigación debe producir un artefacto computacional viable: constructos (lenguaje ubicuo, tipos nominales), modelos (diagramas arquitectónicos, esquemas de dominio), métodos (algoritmos, invariantes) o instanciaciones (código ejecutable de PoC).

2. **Relevancia del Problema:**  
   El artefacto debe abordar un problema técnico u organizacional verificable no resuelto satisfactoriamente por enfoques existentes.

3. **Evaluación del Diseño:**  
   Utilidad, calidad y eficacia del artefacto deben demostrarse mediante métodos de evaluación empírica (suites de pruebas automatizadas, trinquetes de complejidad estática, mediciones de benchmark, verificación formal de invariantes).

4. **Contribuciones de la Investigación:**  
   La investigación debe aportar contribuciones verificables en el área del artefacto diseñado, en los fundamentos de la ingeniería de software o en metodologías aplicadas de diseño.

5. **Rigor en la Investigación:**  
   La construcción y evaluación se apoyan en formalismos matemáticos, patrones consolidados de ingeniería de software (Clean Architecture, DDD, GoF) y teoría de sistemas.

6. **El Diseño como Proceso de Búsqueda:**  
   Descubrir un diseño eficaz es un proceso heurístico iterativo de evaluación de alternativas, cuantificación de trade-offs y convergencia hacia arquitecturas defendibles.

7. **Comunicación de la Investigación:**  
   Los hallazgos deben comunicarse con claridad tanto a audiencias académicas (fundamentación epistemológica, evidencia reproducible) como a profesionales de la industria (contratos de implementación, restricciones operativas).

---

## 3. Integridad Científica, Reproducibilidad & Uso de IA en DSR

Cuando asistentes de IA generativa o agentes automatizados participan en la construcción de artefactos, benchmarks o síntesis bibliográfica, la investigación permanece sujeta a gobernanza científica formal ([`../architecture/agentic-engineering-and-adr-governance.md`](../architecture/agentic-engineering-and-adr-governance.md)):

1. **Autoría Humana & Responsabilidad Exclusiva (COPE, 2023; ACM, 2023):** Los modelos generativos no pueden figurar como autores. Los investigadores humanos asumen la responsabilidad íntegra por la exactitud matemática, validez experimental, originalidad y cumplimiento ético.
2. **Declaración Obligatoria de Herramientas (IEEE PSPB §8.2.1.B.10; ACM, 2023):** Monografías, artículos e informes técnicos deben identificar el sistema de IA empleado, describir el alcance de uso (andamiaje de código, refactorización, scripts de benchmark o edición) y especificar las verificaciones humanas aplicadas.
3. **Confidencialidad en Revisión por Pares (IEEE PSPB §8.2.1.C):** Revisores e investigadores no deben enviar manuscritos inéditos, dictámenes ni conjuntos de datos restringidos a servicios públicos de modelos externos.
4. **Verificación en Fuentes Primarias:** Toda referencia debe comprobarse directamente contra registros primarios de editores (DOI, ISBN, Crossref, IEEE Xplore, ACM DL, catálogo ISO); las citas generadas sin verificación constituyen defectos de integridad.
5. **Reproducibilidad & Trazabilidad de Búsqueda de Diseño:** El prototipado exploratorio asistido por modelos debe permanecer aislado de los entornos fijados de evaluación (dependencias bloqueadas, semillas deterministas, ejecuciones automatizadas de pruebas). Las decisiones iterativas de la Directriz 6 (*El Diseño como Proceso de Búsqueda*) se registran en Architectural Decision Records (ADRs) inmutables respaldados por matrices Pugh/ATAM.

---

## 4. Referencias Académicas & Primarias

- **ACM (2023).** *ACM Policy on Authorship*. Association for Computing Machinery. [acm.org/publications/policies/policy-on-authorship](https://www.acm.org/publications/policies/policy-on-authorship).
- **COPE (2023).** *COPE Position Statement: Authorship and AI Tools*. Committee on Publication Ethics. [publicationethics.org/cope-position-statements/ai-author](https://publicationethics.org/cope-position-statements/ai-author).
- **Hevner, A. R., March, S. T., Park, J., & Ram, S. (2004).** *Design Science in Information Systems Research*. MIS Quarterly, 28(1), 75–105. DOI: `10.2307/25148625`.
- **IEEE (2023).** *IEEE Publication Services and Products Board (PSPB) Operations Manual, Sections 8.2.1.B.10 & 8.2.1.C (Guidelines for Artificial Intelligence-Generated Content)*. [journals.ieeeauthorcenter.ieee.org](https://journals.ieeeauthorcenter.ieee.org/become-an-ieee-journal-author/publishing-ethics/guidelines-and-policies/submission-and-peer-review-policies/).
- **Peffers, K., Tuunanen, T., Rothenberger, M. A., & Chatterjee, S. (2007).** *A Design Science Research Methodology for Information Systems Research*. Journal of Management Information Systems, 24(3), 45–77. DOI: `10.2753/MIS0742-1222240302`.
