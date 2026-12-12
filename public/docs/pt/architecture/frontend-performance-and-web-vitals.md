# 🌐 Performance Frontend, Critical Rendering Path & Core Web Vitals

Este documento estabelece os invariantes de performance no navegador, otimização do Caminho Crítico de Renderização (CRP), higiene de bundles, orçamentos de Core Web Vitals e Real User Monitoring (RUM) para manter interfaces responsivas sob restrições reais de rede e hardware.

---

## 1. Caminho Crítico de Renderização (CRP) & Orçamento da Main Thread

Mesmo quando APIs de backend respondem em poucos milissegundos, construção ineficiente de DOM, scripts bloqueantes ou travamentos na main thread degradam a latência percebida. Todo frame em $60\text{ Hz}$ compartilha um **orçamento rígido de $16.67\text{ ms}$ por frame** (e $8.33\text{ ms}$ em $120\text{ Hz}$), restando cerca de $\approx 10\text{ ms}$ para JavaScript após o trabalho interno do navegador.

```
[ Bytes de Rede (HTML / CSS / JS) ]
        |
        +--------------------+
        v                    v
[ HTML -> Árvore DOM ] [ CSS -> Árvore CSSOM ] (CSS bloqueante atrasa o Paint)
        |                    |
        +---------+----------+
                  v
         [ Árvore de Render ]
                  |
                  v
       [ Layout / Reflow ]     <-- Coordenadas geométricas (evitar leituras síncronas)
                  |
                  v
             [ Paint ]         <-- Rasterização de texto, bordas e sombras em camadas
                  |
                  v
         [ GPU Composite ]     <-- Apenas transform e opacity na GPU a 60-120 Hz
```

### 1.1 Proteção da Main Thread & Zero Layout Thrashing
- **Eliminação de Long Tasks:** Qualquer tarefa JavaScript que ocupe a main thread por $> 50\text{ ms}$ bloqueia entradas do usuário e gera engasgos. Ceda o controle em laços síncronos pesados via `scheduler.yield()` / microlotes ou delegue parsing/criptografia intensiva para **Web Workers**.
- **Eliminar Reflows Síncronos Forçados:** Intercalar escritas no DOM (`element.style.width = ...`) seguidas imediatamente de leituras geométricas (`offsetHeight`, `getBoundingClientRect()`) força o navegador a recalcular o Layout sincronamente dentro do mesmo frame (*layout thrashing*). Agrupe leituras antes das escritas.
- **Animações Exclusivas de Compositor:** Anime estritamente `transform` e `opacity` em camadas promovidas à GPU em vez de disparar Layout/Paint via transições de `top`, `left`, `width` ou `box-shadow`.

---

## 2. Core Web Vitals & Orçamentos Quantitativos RAIL

A performance centrada no usuário é medida pelos **Core Web Vitals do Google** (no percentil $\mathcal{P}_{75}$ em campo entre dispositivos móveis e desktop) e pelo modelo **RAIL**:

| Métrica | Dimensão Medida | Limiar Ideal ($\mathcal{P}_{75}$) | Controles de Engenharia Principais |
| :--- | :--- | :--- | :--- |
| **LCP** (Largest Contentful Paint) | Velocidade de carregamento do conteúdo principal | $\le 2.5\text{ s}$ | `fetchpriority="high"`, HTML SSR/SSG, preload de fonte/imagem hero, zero JS bloqueante, AVIF/WebP dimensionado. |
| **INP** (Interaction to Next Paint) | Responsividade da main thread em toda a sessão | $\le 200\text{ ms}$ | Code splitting, quebra de Long Tasks ($> 50\text{ ms}$), debounce de tarefas secundárias, Web Workers. |
| **CLS** (Cumulative Layout Shift) | Estabilidade visual sem saltos inesperados | $\le 0.1$ | `width`/`height` ou `aspect-ratio` explícitos em mídia, skeletons reservados, `font-display: swap` ajustado. |
| **TTFB** (Time to First Byte) | Roundtrip servidor + rede até o primeiro byte | $\le 800\text{ ms}$ | Cache em Edge CDN, HTTP/2–HTTP/3 (QUIC), TLS 1.3 com retomada de sessão, backend com $\mathcal{P}_{95}$ baixo. |

### 2.1 O Modelo Interativo RAIL
- **Response ($< 100\text{ ms}$):** Responder visualmente a cliques e toques abaixo do limiar de percepção humana.
- **Animation ($< 16\text{ ms}$ por frame):** Manter atualizações determinísticas no compositor sem pausas de GC na main thread.
- **Idle:** Adiar envio de telemetria e pré-carregamentos não urgentes para janelas `requestIdleCallback`.
- **Load:** Entregar estado interativo visível acima da dobra dentro do orçamento de LCP mesmo em redes móveis restritas.

---

## 3. Arquitetura de Bundles, Code Splitting & Cache HTTP

### 3.1 Bundles Minimalistas & Fronteiras Dinâmicas
- **ESM Tree-Shaking & Disciplina de Dependências:** Importe módulos ES estaticamente para eliminar exports mortos; audite o peso de pacotes de terceiros antes de incluí-los.
- **Code Splitting por Rota e Capacidade:** Carregue subsistemas pesados (motores 3D/WebGL, syntax highlighters, editores ricos, bibliotecas de gráficos) via fronteiras `import()` assíncronas para manter o bundle inicial enxuto e rápido na hidratação.
- **Mídia Otimizada & Compressão:** Sirva imagens responsivas em `AVIF` / `WebP` (`srcset`) com `loading="lazy"` abaixo da dobra e comprima texto com **Brotli** (preferencial) ou Gzip.

### 3.2 Cache Imutável por Hash de Conteúdo & Resource Hints
- **Hashing Imutável de Assets:** Compile bundles JS/CSS/fontes com hash criptográfico (`app.<hash>.js`) servindo `Cache-Control: public, max-age=31536000, immutable` e `Cache-Control: no-cache` (revalidação ETag) no HTML de entrada, garantindo visitas repetidas instantâneas sem risco de versão obsoleta.
- **Resource Hints:** Empregue `<link rel="preconnect">` com moderação para origens críticas e `<link rel="preload">` apenas para fontes/imagens hero descobertas tardiamente no CSS.

---

## 4. Modelos de Renderização, Higiene de Runtime & Disciplina de GPU/Memória

### 4.1 Trade-Offs de Topologias de Renderização

| Modelo | Local de Execução | Pontos Fortes | Trade-Offs / Uso Ideal |
| :--- | :--- | :--- | :--- |
| **CSR** (Client-Side Rendering) | Runtime JS no navegador | SPAs ricas e offline-first; hospedagem estática em CDN | LCP inicial pior se o bundle crescer; depende da CPU cliente. |
| **SSG** (Static Site Generation) | Tempo de build (CI/CD) | TTFB em borda $< 50\text{ ms}$, zero custo computacional em picos | Exige rebuild incremental para dados altamente dinâmicos. |
| **SSR / Streaming SSR** | Servidor de Origem / Edge | Primeiro paint rápido, paridade de SEO, envio em chunks | Maior custo de servidor; custo de hidratação na main thread. |
| **Islands / Hidratação Parcial** | Hidratação seletiva no cliente | Zero JS enviado para partes estáticas; INP mínimo | Requer separação clara entre componentes server e client. |

### 4.2 Limites Algorítmicos de DOM & Descarte de Recursos
- **Virtualização de Listas (Janela $\mathcal{O}(k)$):** Nunca monte $10.000$ nós DOM simultaneamente (custo $\mathcal{O}(n)$ de layout/memória). Aplique janelamento para renderizar apenas a fatia visível $k$ mais um pequeno buffer ($\mathcal{O}(k)$ nós constantes).
- **Zero Vazamentos de Listeners / GPU:** Todo efeito montado, `ResizeObserver`/`IntersectionObserver`, requisição com `AbortController`, loop `requestAnimationFrame` e geometria/textura/shader WebGL deve executar limpeza determinística (`.dispose()`) na desmontagem.
- **Acessibilidade & Degradação Adaptativa:** Respeite `prefers-reduced-motion` e pause loops WebGL/canvas fora de tela via `IntersectionObserver` ou Page Visibility API para poupar bateria e carga térmica.

---

## 5. Verificação Sintética vs. RUM em Campo & Invariantes Arquiteturais

Auditorias sintéticas (Lighthouse CI, catracas de tamanho de bundle) barram regressões de forma determinística em PRs, enquanto o **Real User Monitoring (RUM)** via `PerformanceObserver` mede Core Web Vitals reais no percentil $\mathcal{P}_{75}$ em dispositivos e redes diversas. Os dois sinais se complementam.

### Invariantes Obrigatórios
1. **JS Crítico Acotado & Subsistemas Pesados Preguiçosos:** Dependências pesadas de visualização, WebGL e editores residem atrás de fronteiras dinâmicas assíncronas, sem bloquear o paint inicial.
2. **Reserva Explícita de Dimensões & Layout:** Imagens, mídias e slots assíncronos declaram dimensões ou razão de aspecto explícitas para garantir `CLS <= 0.1`.
3. **Limpeza Determinística de Unmount & GPU:** Timers, observers, chamadas de rede e buffers WebGL são obrigatoriamente liberados no teardown do componente.
4. **Cache Imutável de Assets + HTML Revalidado:** Assets com hash de conteúdo usam cabeçalhos `immutable`, enquanto o HTML de entrada revalida atomicamente.

### Anti-Padrões Proibidos
- **Bundles Monolíticos Bloqueantes:** Enviar megabytes de JavaScript de terceiros sem splitting antes de exibir o conteúdo primário.
- **Laços de Layout Síncrono Forçado:** Ler geometria do DOM dentro de loops de mutação causando quedas abaixo de $60\text{ Hz}$.
- **Renderização Ilimitada de DOM:** Montar milhares de linhas de tabela ou itens sem virtualização em memória.
- **Métricas Apenas de Laboratório:** Otimizar apenas notas do Lighthouse local em desktop ignorando latência móvel $\mathcal{P}_{75}$ e gargalos reais de INP em RUM.

---

## 6. Referências Acadêmicas & Primárias

- **Grigorik, I. (2013).** *High Performance Browser Networking: What Every Web Developer Should Know about Networking and Web Performance*. O'Reilly Media. ISBN: `978-1449344764`.
- **W3C Web Performance Working Group.** *Navigation Timing Level 2, Long Tasks API, Largest Contentful Paint (LCP), Event Timing (INP) & Layout Instability API*. W3C Specifications.
- **Google Chrome Web Platform Team (2020–2024).** *Core Web Vitals & The RAIL Performance Model*. `web.dev/vitals`.
