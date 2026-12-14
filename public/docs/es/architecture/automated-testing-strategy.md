# Estrategia de Pruebas Automatizadas & Arquitectura de Verificación

## Espiral de Pruebas de Pressman, Trofeo de Verificación, Técnicas de Diseño, Test Doubles & Ratchets de Cobertura

Este documento codifica la arquitectura de verificación y validación, la taxonomía multinivel de pruebas, las técnicas formales de diseño de pruebas, los test doubles y los trinquetes de calidad automatizados de este repositorio. Unifica la **Espiral de Estrategia de Pruebas de 4 Niveles de Roger Pressman** (Pressman & Maxim, 2020) y **ISO/IEC/IEEE 29119** con la **Pirámide / Trofeo de Pruebas** (Cohn, 2009; Fowler, 2012), estableciendo una base formal de ingeniería aplicable a cualquier lenguaje, framework o entorno de ejecución.

---

## 1. Fundamentos Teóricos de la Verificación & Validación de Software

En la ingeniería de sistemas (**ISO/IEC/IEEE 15288** e **ISO/IEC/IEEE 29119-1:2022**), el aseguramiento de la calidad de software equilibra dos disciplinas complementarias formalizadas por Barry Boehm (1981):

- **Verificación:** *"¿Estamos construyendo el producto de la manera correcta?"* Garantiza que el software cumple rigurosamente con sus especificaciones arquitectónicas, contratos de tipos e invariantes de dominio.
- **Validación:** *"¿Estamos construyendo el producto correcto?"* Garantiza que el software satisface los requisitos de los interesados, escenarios operativos y atributos de calidad ISO/IEC 25010 en su entorno real.

```
       Escalación del Coste de Defectos (Curva Económica de Boehm)
Coste
  ▲
100x│                                          ● Incidente en Producción
    │
 10x│                           ● Defecto en Integración
    │
  1x│            ● Captura en Prueba Unitaria
    └────────────┴──────────────┴──────────────┴─────────────►
               Diseño         Build         Deploy     Ciclo de Vida
```

La ingeniería empírica demuestra que el coste de resolución de defectos aumenta exponencialmente a lo largo del ciclo de vida. Un defecto detectado en pruebas unitarias supone un coste de $1\times$. El mismo defecto hallado en integración cuesta $10\times$, y en producción escala a $100\times$ o más debido a incidencias, recuperación de datos y despliegues de emergencia.

Por tanto, una estrategia rigurosa de pruebas automatizadas es una **necesidad económica esencial para una velocidad sostenible**.

---

## 2. La Espiral de Pressman & Arquitectura Unificada Multicapa

En lugar de tratar los modelos de prueba como excluyentes, este repositorio integra dos ejes ortogonales complementarios:

1. **Simetría de Ciclo de Vida & Trazabilidad de Artefactos (Espiral de Pruebas de Pressman & ISO/IEC/IEEE 29119):** Empareja simétricamente cada artefacto constructivo con un nivel de prueba correspondiente: avanzando hacia adentro en construcción (`Ingeniería de Sistemas` $\to$ `Requisitos` $\to$ `Arquitectura del Software` $\to$ `Código`) y desplegándose hacia afuera en verificación y validación (`Unidad` $\to$ `Integración` $\to$ `Validación` $\to$ `Sistema`).
2. **Economía de Ejecución & Distribución de Volumen (Pirámide de Cohn/Fowler & Trofeo de Verificación):** Distribuye el volumen de pruebas y los presupuestos de latencia entre capas para interceptar defectos lo antes y más barato posible en la curva $1\times / 10\times / 100\times$ de Boehm.

```
             ┌─────────────────────────────────────────────────────────────┐
             │  Nivel 4: Prueba de Sistema (Sistémico & ISO 25010)         │
             │  ┌───────────────────────────────────────────────────────┐  │
             │  │  Nivel 3: Prueba de Validación (Requisitos / UAT)     │  │
             │  │  ┌─────────────────────────────────────────────────┐  │  │
             │  │  │  Nivel 2: Prueba de Integración (Puertos/Seams) │  │  │
             │  │  │  ┌───────────────────────────────────────────┐  │  │  │
             │  │  │  │  Nivel 1: Prueba de Unidad (Caja Blanca)  │  │  │  │
  PRUEBA     │  │  │  │───────────────────────────────────────────│  │  │  │ (SALIDA)
  ═══════════╪══╪══╪══╪═══════════════════════════════════════════╪══╪══╪══╪════════►
  DESARROLLO │  │  │  │                  Código                   │  │  │  │ (ENTRADA)
             │  │  │  └───────────────────────────────────────────┘  │  │  │
             │  │  │        Arquitectura del Software / Diseño       │  │  │
             │  │  └─────────────────────────────────────────────────┘  │  │
             │  │            Requisitos (ISO/IEC/IEEE 29148)            │  │
             │  └───────────────────────────────────────────────────────┘  │
             │         Ingeniería de Sistemas (ISO/IEC/IEEE 15288)         │
             └─────────────────────────────────────────────────────────────┘
               Desarrollo (Entrada): Ing. Sistemas ─► Req ─► Arquitectura ─► Código
               Prueba (Salida):      Unidad ─► Integración ─► Validación ─► Sistema
```

### Mapeo Unificado de Trazabilidad & Economía

| Nivel en la Espiral | Artefacto de Ingeniería Emparejado | Disciplina de Boehm | Lente de Prueba | Tier & Presupuesto | Alcance Primario |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Nivel 1: Unidad** | **Código** | Verificación | Caja Blanca | **Tier 1** ($< 5\text{ms}$) | Funciones puras, entidades de dominio, value objects, invariantes |
| **Nivel 2: Integración** | **Arquitectura del Software / Diseño** | Verificación | Caja Gris | **Tier 2** ($< 100\text{ms}$) | Puertos/adaptadores hexagonales, esquemas, paridad i18n, costuras |
| **Nivel 3: Validación** | **Requisitos (ISO 29148)** | Validación | Caja Negra | **Tier 3a** (Segundos) | Aceptación vía RTM, ATDD/UAT, flujos E2E funcionales, Alpha/Beta |
| **Nivel 4: Sistema** | **Ingeniería de Sistemas (ISO 15288 / 25010)** | Validación | Caja Negra / Operacional | **Tier 3b** (Segundos–Minutos) | Recuperación, Seguridad, Estrés, Rendimiento/Carga, Despliegue |

### Nivel 1 / Tier 1: Prueba de Unidad (`Código` $\leftrightarrow$ `Unidad`)
- **Alcance:** Funciones aisladas, entidades de dominio puras, value objects y algoritmos matemáticos.
- **Invariantes de Ejecución:**
  - Presupuesto de latencia en microsegundos ($< 5\text{ms}$ por prueba).
  - Estrictamente **cero operaciones de E/S** (sin llamadas de red, lecturas de disco ni accesos a base de datos).
  - Determinismo puro: ante entradas idénticas, las salidas son idénticas independientemente del reloj del sistema, SO u orden de ejecución.
- **Propósito:** Verificación de caja blanca de rutas de control internas, flujos de datos, límites locales, ramas de excepción y reglas de negocio mediante TDD (Beck, 2002).

### Nivel 2 / Tier 2: Prueba de Integración (`Arquitectura del Software / Diseño` $\leftrightarrow$ `Integración`)
- **Alcance:** Interacción entre módulos colaboradores, adaptadores de puertos hexagonales (driver/driven), esquemas de serialización, diccionarios de traducción, índices de catálogo y mappers de almacenamiento.
- **Invariantes de Ejecución:**
  - Presupuesto de latencia en milisegundos ($< 100\text{ms}$ por prueba).
  - Verificación de caja gris sobre contratos entre límites arquitectónicos usando Fakes, Stubs o doubles controlados en memoria.
- **Estrategias Incrementales de Integración (Big-Bang Prohibido):**
  - **Integración Bottom-Up:** Verifica primero módulos fundacionales de dominio y utilidades, ensamblando hacia arriba mediante test **Drivers**.
  - **Integración Top-Down:** Verifica orquestadores y casos de uso tempranamente usando **Stubs** o **Fakes** en puertos de salida antes de construir adaptadores concretos.
  - **Integración Sandwich (Híbrida):** Combina comprobaciones Top-Down de orquestación con verificación Bottom-Up de adaptadores alrededor de costuras críticas.
  - **Smoke Testing Continuo:** Ejecuta una verificación rápida de compilación y arranque de ruta crítica en cada merge para detectar regresiones estructurales de inmediato.
  - **Prohibición de Big-Bang:** Integrar múltiples módulos no probados a la vez está prohibido porque impide localizar la causa raíz entre interfaces.

### Nivel 3 / Tier 3a: Prueba de Validación (`Requisitos` $\leftrightarrow$ `Validación`)
- **Alcance:** Conformidad funcional del software ensamblado frente a requisitos formales **ISO/IEC/IEEE 29148** (`WHEN... THEN... AND`) y criterios de aceptación. Marca la transición de Boehm de Verificación (*"construir de la manera correcta"*) a Validación (*"construir el producto correcto"*).
- **Invariantes & Artefactos:**
  - **Matriz de Trazabilidad de Requisitos (RTM):** Vincula cada requisito de negocio y escenario límite directamente con casos de prueba de validación ejecutables.
  - **Pruebas de Aceptación & Flujos E2E Funcionales (ATDD/BDD/UAT):** Ejecución estrictamente de caja negra mediante puntos de entrada públicos (DOM renderizado, eventos de usuario, endpoints REST/RPC) con sincronización basada en eventos y **cero esperas arbitrarias (`sleep()`)**.
  - **Validación Alpha & Beta:** Ciclos controlados previos al lanzamiento (verificación Alpha interna en staging, validación Beta externa con cohortes reales de usuarios) antes de disponibilidad general.

### Nivel 4 / Tier 3b: Prueba de Sistema (`Ingeniería de Sistemas` $\leftrightarrow$ `Sistema`)
- **Alcance:** Validación de extremo a extremo del software integrado en su entorno operativo completo (nodos de cómputo, SO/contenedores, redes, bases de datos, proveedores de identidad) frente a los atributos no funcionales de **ISO/IEC 25010**.
- **Los 5 Subtipos Canónicos de Prueba de Sistema (Pressman):**

| Subtipo de Prueba de Sistema | Objetivo de Verificación Sistémica | Referencia Cruzada Arquitectónica Canónica |
| :--- | :--- | :--- |
| **1. Prueba de Recuperación (Recovery)** | Inyección forzada de fallos, resiliencia ante caídas/reinicios, compensaciones de Sagas, replay de WAL ARIES y drenaje elegante de `SIGTERM`. | [`distributed-resilience-patterns.md`](./distributed-resilience-patterns.md), [`database-internals-and-transaction-theory.md`](./database-internals-and-transaction-theory.md), [`containers-docker-and-cicd-infrastructure.md`](./containers-docker-and-cicd-infrastructure.md) |
| **2. Prueba de Seguridad (Security)** | Control AuthZ fail-closed (anti-BOLA/IDOR), bloqueo de egreso SSRF, controles OWASP ASVS, escaneo Gitleaks, SAST/DAST y redacción de PII. | [`security-network-and-data-protection.md`](./security-network-and-data-protection.md) |
| **3. Prueba de Estrés (Stress)** | Sobrecarga sostenida por encima de la capacidad nominal, backpressure en colas acotadas, load shedding (`HTTP 429`), circuit breakers y límites retrógrados USL de Gunther. | [`scalability-and-high-throughput-architecture.md`](./scalability-and-high-throughput-architecture.md), [`computational-complexity-and-performance.md`](./computational-complexity-and-performance.md) |
| **4. Prueba de Rendimiento / Carga** | Percentiles de latencia de cola ($\mathcal{P}_{95} / \mathcal{P}_{99}$), cotas de flujo por Ley de Little ($L = \lambda W$) y Core Web Vitals ($\mathcal{P}_{75}$ LCP, INP, CLS). | [`observability-and-evidence-based-decisions.md`](./observability-and-evidence-based-decisions.md), [`frontend-performance-and-web-vitals.md`](./frontend-performance-and-web-vitals.md) |
| **5. Prueba de Despliegue / Configuración** | Paridad en SO, navegadores y runtimes de contenedor objetivo, y compatibilidad hacia atrás N-1 en despliegues Expand-and-Contract bajo Blue-Green y Canary. | [`containers-docker-and-cicd-infrastructure.md`](./containers-docker-and-cicd-infrastructure.md) |

#### Subtaxonomía de Rendimiento & Carga (Jiang & Hassan, 2015)

| Tipo de Prueba de Carga | Perfil de Tráfico | Objetivo de Ingeniería |
| :--- | :--- | :--- |
| **Prueba de Carga (Load)** | Tráfico nominal y pico proyectado en producción | Verificar latencia de cola $\mathcal{P}_{95}/\mathcal{P}_{99}$, flujo por Ley de Little ($L = \lambda W$) y Core Web Vitals ($\mathcal{P}_{75}$ LCP/INP/CLS) dentro de los SLOs. |
| **Prueba de Estrés (Stress)** | Sobrecarga sostenida por encima de la capacidad nominal hasta el punto de ruptura | Verificar colas acotadas, load shedding (`HTTP 429`), circuit breakers y límites retrógrados de degradación USL de Gunther ($\kappa$). |
| **Prueba de Picos (Spike)** | Ráfagas abruptas en escalón ($3\times$–$10\times$ de la tasa nominal $\lambda$ en segundos) | Verificar rampa de autoescalado, aislamiento de pool de conexiones y resiliencia de rate limiters sin caídas en cascada. |
| **Prueba de Resistencia (Soak / Endurance)** | Carga constante prolongada (horas a días) | Exponer defectos acumulados con el tiempo como fugas de heap/GPU, descriptores de archivo abiertos, agotamiento de pool y deriva de WAL/compactación. |

---

## 3. Técnicas Formales de Diseño de Pruebas (Myers & ISO/IEC/IEEE 29119-4)

Los casos de prueba en los cuatro niveles de la espiral se derivan sistemáticamente mediante técnicas de caja blanca y caja negra de **Myers (2011)** y **ISO/IEC/IEEE 29119-4**, evitando ejemplos ad-hoc:

| Paradigma | Técnica | Mecanismo | Nivel(es) Primario(s) en la Espiral |
| :--- | :--- | :--- | :--- |
| **Caja Blanca (Estructural)** | **Cobertura de Sentencia, Rama & Condición/MC-DC** | Ejercita cada instrucción ejecutable, resultado de decisión y condición booleana independiente que gobierna el flujo de control. | Nivel 1 (Unidad) |
| **Caja Blanca (Estructural)** | **Prueba de Camino Básico (Basis Path)** | Deriva rutas de ejecución linealmente independientes acotadas por complejidad ciclomática de McCabe y techo cognitivo ($\le 15$). | Nivel 1 (Unidad) / Nivel 2 (Integración) |
| **Caja Negra (Especificación)** | **Partición de Equivalencia (EP)** | Divide dominios de entrada/salida en clases válidas e inválidas para que un representante valide el comportamiento de la clase. | Nivel 1 (Unidad) / Nivel 3 (Validación) |
| **Caja Negra (Especificación)** | **Análisis de Valores Límite (BVA)** | Apunta a los extremos inmediatamente por debajo, en y por encima de los límites (`min - 1`, `min`, `max`, `max + 1`), donde se concentran defectos *off-by-one*. | Nivel 1 (Unidad) / Nivel 3 (Validación) |
| **Caja Negra (Especificación)** | **Tablas de Decisión** | Mapea reglas de negocio combinatorias complejas y políticas multicondición hacia resultados de acción deterministas. | Nivel 2 (Integración) / Nivel 3 (Validación) |
| **Caja Negra (Especificación)** | **Prueba de Transición de Estados** | Verifica transiciones válidas, precondiciones y rechazo de transiciones inválidas en Máquinas de Estado Finito (Sagas, flujos Auth, estados UI). | Nivel 2 (Integración) / Nivel 3 (Validación) |

---

## 4. Disciplinas Transversales & Especializadas de Verificación

Más allá de los cuatro niveles verticales de la espiral, cuatro disciplinas transversales refuerzan la eficacia de las aserciones, la evolución de interfaces y la inclusión de usuarios:

| Disciplina | Nivel / Puerta Primaria | Objetivo de Verificación |
| :--- | :--- | :--- |
| **Prueba de Regresión (Regression)** | Todos los Niveles / Anillo 1–2 CI | Reejecuta suites automatizadas de unidad, integración y validación en cada commit para comprobar persistencia de correcciones y preservación conductual tras refactorizaciones. |
| **Prueba de Contrato Orientada al Consumidor (Robinson, 2006)** | Nivel 2 (Integración) | Valida compatibilidad de esquemas de API y eventos entre productores y consumidores independientes sin desplegar la malla distribuida completa. |
| **Prueba de Mutación (Jia & Harman, 2011)** | Nivel 1 (Unidad) | Inyecta fallos sintácticos sistemáticos (mutantes: condicionales alterados, desvíos off-by-one en límites, llamadas eliminadas) y mide el mutation score ($\text{eliminados} / \text{mutantes no equivalentes}$) más allá de la cobertura de líneas. |
| **Accesibilidad (WCAG 2.2) & Usabilidad** | Nivel 3 (Validación) | Ejecuta comprobaciones automatizadas y manuales de navegación por teclado, estructura ARIA semántica, ratios de contraste, `prefers-reduced-motion` y ergonomía cognitiva bajo W3C WCAG 2.2 Nivel AA. |

---

## 5. Taxonomía de Test Doubles (Gerard Meszaros & Martin Fowler)

Al probar límites entre módulos, desacoplar dependencias requiere un uso disciplinado de **Test Doubles**. Siguiendo a Gerard Meszaros (*xUnit Test Patterns: Refactoring Test Code*, 2007) y Martin Fowler (*Mocks Aren't Stubs*, 2007), distinguimos cinco tipos:

| Tipo de Double | Definición | Caso de Uso Principal |
|---|---|---|
| **Dummy** | Objetos pasados como parámetro pero nunca invocados ni inspeccionados. | Completar listas de parámetros requeridas por constructores. |
| **Stub** | Objetos que devuelven respuestas preconfiguradas durante la prueba. | Simular consultas externas, lectores de configuración o servicios de solo lectura. |
| **Spy** | Stubs que también capturan metadatos de invocación (argumentos, conteo de llamadas). | Verificar que se emitió un evento o notificación con los parámetros esperados. |
| **Mock** | Objetos preprogramados con expectativas explícitas de llamadas; fallan si la secuencia no coincide. | Validar protocolos estrictos de interacción y máquinas de estado. |
| **Fake** | Implementaciones funcionales pero simplificadas e inadecuadas para producción (ej. repositorio en memoria). | Pruebas de integración de alta velocidad sin infraestructura pesada. |

### Las Dos Reglas de Oro de los Test Doubles

1. **Nunca simules lo que no posees:**
   Simular SDKs de terceros vincula las pruebas a detalles que pueden divergir de la realidad. En su lugar, aísla las dependencias externas mediante **Puertos Hexagonales** y simula únicamente tu contrato de puerto interno.
2. **Prioriza Fakes y Stubs frente a Mocks:**
   El exceso de mocks verifica *cómo* funciona el código internamente en lugar de *qué* resultado produce, generando pruebas frágiles que fallan ante refactorizaciones internas válidas.

---

## 6. Ratchets de Calidad & Anti-Patrones Prohibidos

Para evitar que la disciplina de pruebas se degrade con el tiempo, el repositorio impone tres ratchets de calidad:

### 6.1 Ratchet de Umbral de Cobertura Unidireccional
La cobertura de pruebas solo puede incrementarse. Si una mejora arquitectónica aumenta la cobertura del $80\%$ al $85\%$, ese $85\%$ se convierte en el nuevo umbral mínimo innegociable. Cualquier commit que reduzca la cobertura bloquea el pipeline de CI.

### 6.2 TDD como Vector de Diseño
Siguiendo a Kent Beck (2002), escribir la prueba fallida antes de la implementación (*Red $\to$ Green $\to$ Refactor*) obliga a diseñar interfaces desacopladas y limpias. El código difícil de probar refleja un alto acoplamiento o una violación del Principio de Responsabilidad Única (SRP).

### 6.3 Cero Tolerancia a Pruebas Inestables (Flaky Tests)
Una prueba intermitente destruye la confianza en el CI. Las pruebas inestables deben aislarse de inmediato, analizarse hasta la causa raíz y subsanarse.

### 6.4 Anti-Patrones Prohibidos
- **Integración Big-Bang:** Integrar múltiples componentes no probados simultáneamente, impidiendo localizar defectos entre costuras de subsistemas.
- **Pirámide Invertida / Cono de Helado:** Trasladar lógica combinatoria pura a pruebas lentas de navegador en Nivel 3 en lugar de cubrirla exhaustivamente en Nivel 1 (Unidad).
- **Simulación de Internals de Terceros No Propios:** Simular SDKs externos o drivers de bases de datos directamente en lugar de encapsularlos tras Puertos Hexagonales propios.
- **Sincronización Arbitraria con `sleep()`:** Depender de pausas fijas en lugar de aserciones deterministas basadas en eventos y selectores con espera automática.
- **Requisitos Sin Trazabilidad:** Entregar funcionalidades sin vínculo en la RTM entre requisitos ISO/IEC/IEEE 29148 y casos ejecutables de Validación (Nivel 3).

---

## 7. Integración en Pipelines Automatizados

La ejecución de pruebas se organiza en fases progresivas alineadas con los **Tres Anillos Concéntricos de Calidad** ([`gitflow-and-branching-strategy.md`](./gitflow-and-branching-strategy.md)):

```bash
# 1. Verificación Unitaria Nivel 1 (Anillo 1 Pre-Commit & Ciclo TDD, < 5s)
npm run test:unit

# 2. Verificación de Integración Nivel 2 (Contratos, Esquemas & Puertos)
npm run test:integration

# 3. Puerta Automatizada Completa (Anillo 2 CI: Unidad + Integración + Validación)
npm test
```

- **Anillo 1 (Pre-Commit Local, $< 5\text{s}$):** Ejecuta pruebas de Unidad (Nivel 1) junto con escaneo de secretos Gitleaks en staging, formateo/lint y typecheck estático.
- **Anillo 2 (Puerta Estéril de PR en CI):** Ejecuta la suite completa de Nivel 1 (Unidad), Nivel 2 (Integración), Nivel 3 (Validación: aceptación/E2E funcional), techo de complejidad cognitiva ($\le 15$) y controles SAST.
- **Anillo 3 (Staging & Promoción CD a Producción):** Ejecuta pruebas de Sistema (Nivel 4: Recuperación, Seguridad/DAST, Carga/Estrés/Picos/Soak, paridad de despliegue) y puertas automatizadas de divergencia estadística Canary ($\alpha = 0.01$).

---

## 8. Referencias Académicas & Primarias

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
