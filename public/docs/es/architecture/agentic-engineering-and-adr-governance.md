# Ingeniería de Software Asistida por IA, Gobernanza por ADRs & Rigor Científico

## Oráculos Deterministas de Verificación, Architectural Decision Records (Nygard / MADR / ISO 42010), Controles Empíricos & Procedencia Académica

Este documento especifica los controles de ingeniería, la gobernanza de decisiones y los requisitos de procedencia académica para repositorios desarrollados con asistencia de inteligencia artificial generativa. El enfoque combina síntesis estocástica con oráculos deterministas de verificación, Architectural Decision Records (ADRs) inmutables y normas formales de autoría científica.

---

## 1. Control Sociotécnico de la Síntesis Estocástica de Código

Estudios empíricos de seguridad en ingeniería de software establecen dos riesgos centrales en el código producido por Modelos de Lenguaje de Gran Escala (LLMs):

1. **Prevalencia de Defectos y Vulnerabilidades:** Pearce et al. (2022) hallaron que aproximadamente el $40\%$ de las sugerencias de código generadas en escenarios críticos de CWE contenían vulnerabilidades explotables (como inyección SQL, path traversal y credenciales fijas en código).
2. **Sesgo de Falsa Confianza:** Perry et al. (2023) observaron en estudios controlados que los desarrolladores asistidos por modelos de IA produjeron código significativamente menos seguro mientras reportaban mayor confianza en la seguridad de sus implementaciones.
3. **Modos Duales de Interacción:** Barke, James y Polikarpova (2023) clasificaron la interacción de programadores con modelos generadores de código en dos modos distintos: **aceleración** (completar rápidamente estructuras conocidas) y **exploración** (investigar APIs o alternativas de diseño desconocidas).

Las salidas generativas no verificadas corresponden directamente a la **Cadena de Confiabilidad de Avizienis** ([`../foundation/systems-engineering-and-dependability.md`](../foundation/systems-engineering-and-dependability.md)): una alucinación plausible o la omisión de una validación límite ingresa al código como **Defecto (Fault)**, se activa en ejecución como **Error** de estado interno y se propaga por las interfaces como **Fallo (Failure)** observable. Bajo la Teoría General de Sistemas ([`../foundation/systems-theory-and-pillars.md`](../foundation/systems-theory-and-pillars.md)), las barreras automatizadas de verificación inyectan **neguentropía** en este ciclo estocástico:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    Especificación, Restricciones & ADRs                 │
│     (Requisitos ISO 29148, Reglas de Dominio, Contratos AST Actuales)   │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Síntesis Estocástica (Humano + LLM)                  │
│        Aceleración (Patrones Conocidos) / Exploración (Alternativas)    │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                  Oráculos Deterministas de Verificación                 │
│  1. Anclaje AST & Símbolos      4. Complejidad (<= 15) & Techos Clones  │
│  2. Compilador & Esquemas       5. SAST, Gitleaks & OWASP ASVS          │
│  3. Pruebas Espiral de Pressman 6. Superficies Huérfanas & Diff (<=400) │
└────────────────────┬──────────────────────────────────┬─────────────────┘
                     │ Fallo (Diagnóstico Objetivo)     │ Puertas Superadas
                     └──────────────┐                   ▼
                                    │     ┌───────────────────────────────┐
                                    │     │ Revisión Humana & Responsabil.│
                                    │     │  (Aprobación, ADR, Merge)     │
                                    │     └───────────────────────────────┘
                                    │
                                    └───► Rechazar / Refinar Síntesis
```

---

## 2. Oráculos Deterministas de Verificación & Controles Operativos

Las herramientas generativas operan estrictamente como proponentes sin privilegios. Ningún código generado ingresa a las ramas principales sin superar seis capas deterministas:

| Capa de Control | Mecanismo de Verificación | Clase de Defecto Neutralizada | Referencia Cruzada Canónica |
| :--- | :--- | :--- | :--- |
| **1. Anclaje AST & Símbolos** | Inspección directa de declaraciones, tipos de parámetros, exportaciones y llamadas antes de editar. | APIs inventadas, firmas incorrectas, renombrados parciales con llamadores residuales. | Herramientas AST `ck-*` |
| **2. Tipado Estático & Esquemas** | Compilación estricta combinada con validación de borde fail-closed (`Zod` / JSON Schema). | Deuda de fallbacks ocultos, payloads sin tipar, coerciones implícitas. | [`engineering-quality-and-invariants.md`](./engineering-quality-and-invariants.md) |
| **3. Pruebas Automatizadas Multinivel** | TDD y suites de la espiral de 4 niveles de Pressman (Unidad, Integración, Validación, Sistema). | Regresiones lógicas, deriva de contrato, requisitos no verificados. | [`automated-testing-strategy.md`](./automated-testing-strategy.md) |
| **4. Puertas Estructurales & Complejidad** | Techo de complejidad cognitiva ($\le 15$), cero clones Tipo-1/Tipo-2, escáneres de código muerto. | Funciones monolíticas generadas, duplicación de reglas de negocio, exports huérfanos. | [`engineering-quality-and-invariants.md`](./engineering-quality-and-invariants.md) |
| **5. Seguridad & Escaneo de Secretos** | SAST, `gitleaks` en historial completo, controles OWASP ASVS, autorización fail-closed. | Patrones CWE observados por Pearce (2022) y Perry (2023), fuga de tokens. | [`security-network-and-data-protection.md`](./security-network-and-data-protection.md) |
| **6. Diffs Acotados & Revisión Humana** | PRs limitados a $\le 400\text{ LOC}$, entrega completa sin placeholders, auditoría del revisor. | Lotes extensos sin revisar, stubs truncados (`TODO`), dilución de responsabilidad. | [`gitflow-and-branching-strategy.md`](./gitflow-and-branching-strategy.md) |

---

## 3. Architectural Decision Records (ADRs) & Análisis Formal de Trade-Offs

Basados en la norma **ISO/IEC/IEEE 42010:2022** (racional arquitectónico), **Tyree & Akerman (2005)**, **Nygard (2011)**, **MADR (Kopp, Armbruster, & Zimmermann, 2018)** y **ATAM (Kazman, Klein, & Clements, 2000)**, las decisiones estructurales relevantes exigen **Architectural Decision Records** versionados (`docs/adr/NNNN-titulo-corto.md`).

### 3.1 ADRs como Memoria Persistente Entre Sesiones
Las sesiones sin estado de agentes de IA y los relevos de equipo pierden contexto informal. Sin ADRs versionados, las sesiones posteriores proponen repetidamente bibliotecas ya descartadas, motores de almacenamiento incompatibles o atajos entre capas. Los ADRs versionados vinculan a ingenieros y asistentes de código a las restricciones, criterios y trade-offs aceptados a lo largo del tiempo.

### 3.2 Ciclo de Vida Inmutable Append-Only
Los ADRs aceptados son registros históricos inmutables. Cuando la telemetría empírica, los límites de escala o los requisitos de negocio invalidan una decisión previa, no se reescribe el archivo pasado; se añade un nuevo ADR numerado (`Superseded by ADR-XXXX`):

```
  [ Proposed ] ──► [ Accepted ] ──► [ Deprecated ]
       │                 │
       │                 └──► [ Superseded by ADR-XXXX ]
       ▼
  [ Rejected ]
```

### 3.3 Esquema Canónico MADR / Nygard

| Campo del ADR | Contenido Obligatorio | Método / Norma de Ingeniería |
| :--- | :--- | :--- |
| **Título & ID** | Número secuencial y frase nominal concisa (`ADR-0014: Transactional Outbox para Eventos de Facturación`). | Nygard (2011) |
| **Estado & Fecha** | Estado en el ciclo (`Proposed`, `Accepted`, `Rejected`, `Deprecated`, `Superseded by ADR-YYYY`) y fecha ISO-8601. | Nygard (2011) / MADR |
| **Contexto & Impulsores Empíricos** | Restricciones técnicas, cuellos de botella medidos (latencia $\mathcal{P}_{99}$, cola vía Ley de Little, conteo de fallos) y requisitos de negocio. | ISO/IEC/IEEE 42010:2022 |
| **Impulsores de Decisión (Atributos de Calidad)** | Atributos **ISO/IEC 25010** explícitos y puntos de sensibilidad o trade-off del **ATAM**. | Kazman et al. (2000, ATAM) |
| **Opciones Consideradas** | Mínimo de dos alternativas viables evaluadas cuantitativamente mediante **Matriz de Pugh Ponderada** y **Frontera de Pareto**. | [`../foundation/systems-engineering-and-dependability.md`](../foundation/systems-engineering-and-dependability.md) |
| **Opción Elegida & Justificación** | Arquitectura seleccionada, reglas concretas de frontera y contratos de interfaz que justifican el trade-off. | Tyree & Akerman (2005) |
| **Consecuencias & Plan de Rollback** | Garantías positivas, coste operativo, compatibilidad N-1 en migración y ruta explícita de reversión. | MADR (Kopp et al., 2018) |
| **Evidencia de Verificación** | Pruebas ejecutables, benchmarks, umbrales de divergencia canary o puertas estáticas que prueban conformidad. | [`observability-and-evidence-based-decisions.md`](./observability-and-evidence-based-decisions.md) |

### 3.4 Criterios Obligatorios de Disparo para ADRs
Redacte un ADR siempre que un cambio introduzca:
1. Una nueva dependencia externa, motor de base de datos, capa de caché, broker de mensajería o protocolo de comunicación.
2. Un cambio en límites de capas, puertos hexagonales o contratos de versionado de API pública.
3. Una modificación en perímetros de autenticación, autorización, criptografía o confianza de red.
4. Un trade-off entre consistencia, disponibilidad o latencia bajo CAP/PACELC o cotas de escalabilidad USL.
5. Una reversión o sustitución intencional de un ADR aceptado previamente.

---

## 4. Integración en la Investigación Académica & Procedencia Epistémica

Cuando las herramientas de IA generativa apoyan monografías, benchmarks o artefactos de **Design Science Research (DSR)** ([`../foundation/academic-methodology-dsr.md`](../foundation/academic-methodology-dsr.md)), los flujos deben cumplir normas formales de integridad científica:

1. **Autoría Humana & Responsabilidad Exclusiva (COPE, 2023; ACM, 2023):** Los modelos generativos y agentes automatizados no pueden figurar como coautores porque no pueden asumir responsabilidad legal, ética ni científica. Los investigadores humanos responden íntegramente por la validez, originalidad y exactitud del trabajo.
2. **Declaración Obligatoria de Uso (IEEE PSPB §8.2.1.B.10; ACM, 2023):** Artículos, tesis e informes técnicos deben declarar nombre/versión del modelo, alcance del uso (andamiaje de código, refactorización, scripts estadísticos o edición textual) y los procedimientos humanos de verificación en Métodos o Agradecimientos.
3. **Confidencialidad en Revisión por Pares (IEEE PSPB §8.2.1.C):** Revisores e investigadores no deben enviar manuscritos inéditos, artefactos bajo revisión ciega o conjuntos de datos restringidos a endpoints públicos de modelos de terceros.
4. **Verificación en Fuentes Primarias:** Los modelos generativos fabrican con frecuencia DOIs, ISBNs o atribuciones plausibles. Toda referencia en documentación científica debe comprobarse directamente contra registros primarios (DOI, Crossref, IEEE Xplore, ACM DL, catálogo ISO) antes de su inclusión.
5. **Reproducibilidad Experimental Determinista:** El prototipado exploratorio con LLMs debe mantenerse aislado de las ejecuciones formales de evaluación. Los experimentos publicados exigen toolchains fijadas, lockfiles, semillas aleatorias deterministas, scripts versionados y ADRs inmutables que registren las iteraciones de la Directriz 6 de Hevner (*El Diseño como Proceso de Búsqueda*).

---

## 5. Invariantes Obligatorios, Tono Documental & Anti-Patrones Prohibidos

### Invariantes Obligatorios de Ingeniería
1. **Aceptación Solo Tras Verificación:** Todo diff asistido por IA supera inspección AST de símbolos, tipado estático, techos de complejidad, escaneo de seguridad y pruebas automatizadas antes de su revisión.
2. **Decisiones Arquitectónicas Trazables:** Los cambios estructurales relevantes cuentan con un ADR inmutable que vincula impulsores, trade-offs Pugh/ATAM y criterios de verificación.
3. **Atribución Académica Comprobada:** Cada cita apunta a una fuente primaria verificada, y los artefactos científicos declaran el uso de IA según COPE, ACM e IEEE.
4. **Invariante de Tono Documental & Prosa Técnica:** Las especificaciones técnicas y documentos arquitectónicos emplean prosa objetiva y concisa al estilo IEEE/ACM/RFC. Emojis decorativos en títulos, adjetivos promocionales inflados, antítesis retóricas, rayas excesivas en prosa y afirmaciones sin evidencia quedan excluidos por degradar la precisión técnica y la credibilidad de ingeniería.

### Anti-Patrones Prohibidos
- **Aceptación No Verificada de Código:** Integrar funciones generadas sin confirmar símbolos referenciados, rutas de error o cobertura de pruebas.
- **Deriva Arquitectónica Silenciosa:** Introducir frameworks, colas o acoplamientos entre sesiones sin registrar un ADR, generando reversiones recurrentes.
- **Citas Fabricadas o Sin Comprobar:** Copiar títulos, años, DOIs o fragmentos generados por modelos sin verificación en la fuente primaria.
- **Exposición de Manuscritos Confidenciales:** Introducir textos bajo revisión por pares o datos propietarios en interfaces públicas no autorizadas.
- **Prosa Inflada en Documentación Técnica:** Sustituir métricas, invariantes y límites formales por adjetivos vagos o frases genéricas de relleno.

---

## 6. Referencias Académicas & Primarias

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
