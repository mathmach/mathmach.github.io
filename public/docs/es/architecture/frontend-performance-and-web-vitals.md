# 🌐 Rendimiento Frontend, Critical Rendering Path & Core Web Vitals

Este documento establece los invariantes de rendimiento en el navegador, la optimización del Camino Crítico de Renderizado (CRP), higiene de bundles, presupuestos de Core Web Vitals y Real User Monitoring (RUM) para mantener interfaces responsivas bajo restricciones reales de red y hardware.

---

## 1. Camino Crítico de Renderizado (CRP) & Presupuesto del Hilo Principal

Incluso cuando las APIs backend responden en pocos milisegundos, una construcción ineficiente del DOM, scripts bloqueantes o pausas en el hilo principal degradan la latencia percibida. Cada fotograma a $60\text{ Hz}$ comparte un **presupuesto estricto de $16.67\text{ ms}$ por frame** (y $8.33\text{ ms}$ a $120\text{ Hz}$), dejando unos $\approx 10\text{ ms}$ para JavaScript tras las tareas internas del navegador.

```
[ Bytes de Red (HTML / CSS / JS) ]
        |
        +--------------------+
        v                    v
[ HTML -> Árbol DOM ]  [ CSS -> Árbol CSSOM ] (CSS bloqueante retrasa el Paint)
        |                    |
        +---------+----------+
                  v
         [ Árbol de Render ]
                  |
                  v
       [ Layout / Reflow ]     <-- Coordenadas geométricas (evitar lecturas síncronas)
                  |
                  v
             [ Paint ]         <-- Rasterización de texto, bordes y sombras en capas
                  |
                  v
         [ GPU Composite ]     <-- Solo transform y opacity en GPU a 60-120 Hz
```

### 1.1 Protección del Hilo Principal & Cero Layout Thrashing
- **Eliminación de Long Tasks:** Cualquier tarea JavaScript que ocupe el hilo principal por $> 50\text{ ms}$ bloquea la interacción del usuario y provoca tirones. Ceda el control en bucles síncronos pesados mediante `scheduler.yield()` / microlotes o delegue análisis/criptografía intensiva a **Web Workers**.
- **Eliminar Reflows Síncronos Forzados:** Intercalar escrituras en el DOM (`element.style.width = ...`) seguidas de lecturas geométricas (`offsetHeight`, `getBoundingClientRect()`) obliga al navegador a recalcular el Layout síncronamente dentro de un mismo frame (*layout thrashing*). Agrupe lecturas antes que escrituras.
- **Animaciones Exclusivas de Compositor:** Anime únicamente `transform` y `opacity` en capas promovidas a la GPU en lugar de disparar Layout/Paint mediante transiciones de `top`, `left`, `width` o `box-shadow`.

---

## 2. Core Web Vitals & Presupuestos Cuantitativos RAIL

El rendimiento centrado en el usuario se evalúa mediante **Google Core Web Vitals** (en el percentil $\mathcal{P}_{75}$ de campo en móvil y escritorio) y el modelo **RAIL**:

| Métrica | Dimensión Medida | Umbral Óptimo ($\mathcal{P}_{75}$) | Controles de Ingeniería Principales |
| :--- | :--- | :--- | :--- |
| **LCP** (Largest Contentful Paint) | Velocidad de carga del contenido principal | $\le 2.5\text{ s}$ | `fetchpriority="high"`, HTML SSR/SSG, precarga de fuente/imagen hero, cero JS bloqueante, AVIF/WebP dimensionado. |
| **INP** (Interaction to Next Paint) | Capacidad de respuesta del hilo principal | $\le 200\text{ ms}$ | Code splitting, división de Long Tasks ($> 50\text{ ms}$), debounce de trabajo secundario, Web Workers. |
| **CLS** (Cumulative Layout Shift) | Estabilidad visual sin saltos inesperados | $\le 0.1$ | `width`/`height` o `aspect-ratio` explícitos en medios, skeletons reservados, `font-display: swap` ajustado. |
| **TTFB** (Time to First Byte) | Roundtrip servidor + red hasta el primer byte | $\le 800\text{ ms}$ | Caché en Edge CDN, HTTP/2–HTTP/3 (QUIC), TLS 1.3 con reanudación de sesión, backend con $\mathcal{P}_{95}$ bajo. |

### 2.1 El Modelo Interactivo RAIL
- **Response ($< 100\text{ ms}$):** Confirmar visualmente clics y toques por debajo del umbral de percepción humana.
- **Animation ($< 16\text{ ms}$ por frame):** Mantener actualizaciones determinísticas en el compositor sin pausas de GC en el hilo principal.
- **Idle:** Diferir envío de telemetría y precargas no urgentes a ventanas `requestIdleCallback`.
- **Load:** Entregar estado interactivo sobre el pliegue dentro del presupuesto LCP incluso en redes móviles limitadas.

---

## 3. Arquitectura de Bundles, Code Splitting & Caché HTTP

### 3.1 Bundles Minimalistas & Fronteras Dinámicas
- **ESM Tree-Shaking & Disciplina de Dependencias:** Importe módulos ES estáticamente para eliminar exportaciones muertas; audite el peso de paquetes de terceros antes de añadir dependencias.
- **Code Splitting por Ruta y Capacidad:** Cargue subsistemas pesados (motores 3D/WebGL, resaltadores de sintaxis, editores enriquecidos, gráficas) tras fronteras `import()` asíncronas para que el bundle inicial analice e hidrate con rapidez.
- **Medios Optimizados & Compresión:** Sirva imágenes responsivas en `AVIF` / `WebP` (`srcset`) con `loading="lazy"` bajo el pliegue y comprima payloads de texto con **Brotli** (preferido) o Gzip.

### 3.2 Caché Inmutable por Hash de Contenido & Resource Hints
- **Hashing Inmutable de Assets:** Compile bundles JS/CSS/fuentes con hash criptográfico (`app.<hash>.js`) sirviendo `Cache-Control: public, max-age=31536000, immutable` y `Cache-Control: no-cache` (revalidación ETag) en el HTML de entrada, logrando visitas repetidas instantáneas sin riesgo de caché obsoleta.
- **Resource Hints:** Use `<link rel="preconnect">` con moderación en orígenes críticos y `<link rel="preload">` solo para fuentes/medios hero descubiertos tarde en CSS.

---

## 4. Modelos de Renderizado, Higiene de Runtime & Disciplina de GPU/Memoria

### 4.1 Trade-Offs entre Topologías de Renderizado

| Modelo | Lugar de Ejecución | Fortalezas | Trade-Offs / Uso Óptimo |
| :--- | :--- | :--- | :--- |
| **CSR** (Client-Side Rendering) | Runtime JS del navegador | SPAs ricas y offline-first; hosting estático en CDN | LCP inicial más lento si crece el bundle; depende de CPU cliente. |
| **SSG** (Static Site Generation) | Tiempo de build (CI/CD) | TTFB en borde $< 50\text{ ms}$, cero cómputo de origen en picos | Requiere reconstrucción incremental para datos muy dinámicos. |
| **SSR / Streaming SSR** | Servidor Origen / Edge | Primer paint veloz, paridad SEO, envío en chunks | Mayor coste de cómputo servidor; coste de hidratación en cliente. |
| **Islands / Hidratación Parcial** | Hidratación selectiva cliente | Cero JS enviado para partes estáticas; INP mínimo | Requiere separación explícita entre componentes server y client. |

### 4.2 Límites Algorítmicos de DOM & Liberación de Recursos
- **Virtualización de Listas (Ventana $\mathcal{O}(k)$):** Nunca monte $10.000$ nodos DOM simultáneamente (coste $\mathcal{O}(n)$ de layout/memoria). Aplique ventaneo para renderizar solo la porción visible $k$ más un pequeño buffer ($\mathcal{O}(k)$ nodos constantes).
- **Cero Fugas de Listeners / GPU:** Todo efecto montado, `ResizeObserver`/`IntersectionObserver`, petición con `AbortController`, bucle `requestAnimationFrame` y geometría/textura/shader WebGL debe ejecutar limpieza determinística (`.dispose()`) al desmontarse.
- **Accesibilidad & Degradación Adaptativa:** Respete `prefers-reduced-motion` y pause bucles WebGL/canvas fuera de vista mediante `IntersectionObserver` o Page Visibility API para preservar batería y margen térmico.

---

## 5. Verificación Sintética vs. RUM en Campo & Invariantes Arquitectónicos

Las auditorías sintéticas (Lighthouse CI, trinquetes de tamaño de bundle) frenan regresiones de manera determinística en PRs, mientras **Real User Monitoring (RUM)** vía `PerformanceObserver` mide Core Web Vitals reales al $\mathcal{P}_{75}$ en dispositivos y redes diversas. Ambas señales se complementan.

### Invariantes Obligatorios
1. **JS Crítico Acotado & Subsistemas Pesados Diferidos:** Dependencias pesadas de visualización, WebGL y editores residen tras fronteras dinámicas asíncronas, sin bloquear el paint inicial.
2. **Reserva Explícita de Medios & Layout:** Imágenes, incrustaciones y huecos asíncronos declaran dimensiones explícitas para garantizar `CLS <= 0.1`.
3. **Limpieza Determinística en Unmount & GPU:** Temporizadores, observadores, peticiones de red y buffers WebGL se liberan estrictamente en el teardown del componente.
4. **Caché Inmutable de Assets + HTML Revalidado:** Los assets con hash de contenido llevan cabeceras `immutable` mientras el punto de entrada HTML revalida atómicamente.

### Anti-Patrones Prohibidos
- **Bundles Monolíticos Bloqueantes:** Enviar megabytes de JavaScript de terceros sin dividir antes de mostrar contenido primario.
- **Bucles de Layout Síncrono Forzado:** Leer geometría del DOM dentro de bucles de mutación provocando caídas por debajo de $60\text{ Hz}$.
- **Renderizado Ilimitado de DOM:** Montar miles de filas de tabla o mensajes sin virtualización en memoria.
- **Métricas Solo de Laboratorio:** Optimizar únicamente puntuaciones locales de Lighthouse en escritorio ignorando latencia móvil $\mathcal{P}_{75}$ y cuellos de INP en RUM.

---

## 6. Referencias Académicas & Primarias

- **Grigorik, I. (2013).** *High Performance Browser Networking: What Every Web Developer Should Know about Networking and Web Performance*. O'Reilly Media. ISBN: `978-1449344764`.
- **W3C Web Performance Working Group.** *Navigation Timing Level 2, Long Tasks API, Largest Contentful Paint (LCP), Event Timing (INP) & Layout Instability API*. W3C Specifications.
- **Google Chrome Web Platform Team (2020–2024).** *Core Web Vitals & The RAIL Performance Model*. `web.dev/vitals`.
