# 🌐 Frontend Performance, Critical Rendering Path & Core Web Vitals

This document establishes browser-side performance invariants, Critical Rendering Path (CRP) optimization, bundle hygiene, Core Web Vitals budgets, and Real User Monitoring (RUM) practices that keep user interfaces responsive under real network and hardware constraints.

---

## 1. Browser Critical Rendering Path (CRP) & Main-Thread Budget

Even when backend APIs respond in single-digit milliseconds, inefficient DOM construction, render-blocking scripts, or main-thread stalls degrade perceived latency. Every browser frame at $60\text{ Hz}$ shares a strict **$16.67\text{ ms}$ total frame budget** (and $8.33\text{ ms}$ at $120\text{ Hz}$), leaving roughly $\approx 10\text{ ms}$ for JavaScript after browser housekeeping.

```
[ Network Bytes (HTML / CSS / JS) ]
        |
        +--------------------+
        v                    v
[ HTML -> DOM Tree ]  [ CSS -> CSSOM Tree ]   (Render-blocking CSS delays Paint)
        |                    |
        +---------+----------+
                  v
           [ Render Tree ]
                  |
                  v
       [ Layout / Reflow ]     <-- Geometric coordinates (avoid forced sync reads)
                  |
                  v
             [ Paint ]         <-- Rasterizing text, borders, shadows into layers
                  |
                  v
         [ GPU Composite ]     <-- Compositor-only transform & opacity at 60-120 Hz
```

### 1.1 Main-Thread Protection & Zero Layout Thrashing
- **Long Task Elimination:** Any JavaScript task occupying the main thread for $> 50\text{ ms}$ blocks input handling and causes dropped frames. Yield heavy synchronous loops via `scheduler.yield()` / chunked micro-batches or offload CPU-bound parsing/cryptography to **Web Workers**.
- **Eliminate Forced Synchronous Reflows:** Interleaving DOM writes (`element.style.width = ...`) followed immediately by geometric reads (`offsetHeight`, `getBoundingClientRect()`) forces the browser to recompute Layout synchronously inside a single frame (*layout thrashing*). Batch DOM reads before writes.
- **Compositor-Only Animations:** Animate strictly `transform` and `opacity` on promoted GPU layers rather than triggering Layout/Paint via `top`, `left`, `width`, or `box-shadow` transitions.

---

## 2. Core Web Vitals & RAIL Quantitative Budgets

User-centric performance is measured against **Google Core Web Vitals** (at the $\mathcal{P}_{75}$ field percentile across mobile and desktop) and the **RAIL** responsiveness model:

| Metric | Dimension Measured | Good Threshold ($\mathcal{P}_{75}$) | Primary Engineering Controls |
| :--- | :--- | :--- | :--- |
| **LCP** (Largest Contentful Paint) | Loading speed of primary viewport content | $\le 2.5\text{ s}$ | `fetchpriority="high"`, SSR/SSG HTML, preloaded hero font/image, zero render-blocking JS, AVIF/WebP sizing. |
| **INP** (Interaction to Next Paint) | Full-session main-thread input responsiveness | $\le 200\text{ ms}$ | Code splitting, breaking up Long Tasks ($> 50\text{ ms}$), debouncing non-urgent work, Web Workers. |
| **CLS** (Cumulative Layout Shift) | Visual stability without unexpected jumps | $\le 0.1$ | Explicit `width`/`height` or `aspect-ratio` on media, reserved skeleton slots, `font-display: swap` metric-matched fallbacks. |
| **TTFB** (Time to First Byte) | Server + network roundtrip to first byte | $\le 800\text{ ms}$ | Edge CDN caching, HTTP/2–HTTP/3 (QUIC), TLS 1.3 0-RTT/session resumption, fast backend $\mathcal{P}_{95}$. |

### 2.1 The RAIL Interactive Model
- **Response ($< 100\text{ ms}$):** Acknowledge user clicks/taps visually before the human perception boundary.
- **Animation ($< 16\text{ ms}$ per frame):** Maintain deterministic compositor updates without main-thread GC pauses.
- **Idle:** Defer telemetry flushing and non-critical prefetching into `requestIdleCallback` windows.
- **Load:** Deliver interactive above-the-fold state cleanly within the LCP budget over constrained mobile networks.

---

## 3. Bundle Architecture, Code Splitting & HTTP Caching

### 3.1 Minimalist Bundles & Dynamic Boundaries
- **ESM Tree-Shaking & Dependency Discipline:** Author and import ES modules statically so bundlers eliminate dead exports; audit third-party package weight before adding dependencies.
- **Route & Capability Code Splitting:** Lazy-load heavy runtime subsystems (3D/WebGL engines, syntax highlighters, rich text editors, chart suites) via dynamic `import()` boundaries so the initial critical bundle parses and hydrates rapidly.
- **Selective Media & Compression:** Serve `AVIF` / `WebP` responsive assets (`srcset`) with native `loading="lazy"` below the fold, and compress text payloads with **Brotli** (preferred) or Gzip.

### 3.2 Immutable Content-Hashed Caching & Resource Hints
- **Long-Lived Asset Hashing:** Compile JS/CSS/font bundles with cryptographic content hashes (`app.<hash>.js`) and serve `Cache-Control: public, max-age=31536000, immutable` alongside `Cache-Control: no-cache` (ETag revalidation) on the HTML entrypoint, yielding instant repeat visits with zero stale deployment risk.
- **Resource Hints:** Use `<link rel="preconnect">` sparingly for critical third-party origins and `<link rel="preload">` strictly for above-the-fold hero media/fonts discovered late in CSS.

---

## 4. Rendering Models, Runtime Hygiene & GPU/Memory Discipline

### 4.1 Rendering Topology Trade-Offs

| Model | Execution Locus | Strengths | Trade-Offs / Optimal Use |
| :--- | :--- | :--- | :--- |
| **CSR** (Client-Side Rendering) | Browser JS runtime | Rich offline-capable SPAs; simple static CDN hosting | Slower initial LCP if bundle grows; relies on client CPU. |
| **SSG** (Static Site Generation) | Build time (CI/CD) | Sub-50ms edge TTFB, zero origin compute under spikes | Requires incremental rebuilds for highly dynamic datasets. |
| **SSR / Streaming SSR** | Origin / Edge server | Fast first paint, SEO parity, progressive chunk flush | Higher server compute cost; hydration main-thread cost. |
| **Islands / Partial Hydration** | Selective client hydration | Zero JS shipped for static content; minimal INP | Requires clear server/client component boundary design. |

### 4.2 Algorithmic DOM Bounds & Resource Disposal
- **List Virtualization ($\mathcal{O}(k)$ Windowing):** Never mount $10,000$ DOM nodes simultaneously ($\mathcal{O}(n)$ layout/memory cost). Window large lists/tables to render only the visible viewport slice $k$ plus a small overscan buffer ($\mathcal{O}(k)$ constant DOM nodes).
- **Zero Listener / GPU Memory Leaks:** Every mounted effect, `ResizeObserver`/`IntersectionObserver`, `AbortController` fetch, animation loop (`requestAnimationFrame`), and WebGL geometry/texture/shader material must execute deterministic cleanup (`.dispose()`) on unmount.
- **Accessibility & Adaptive Degradation:** Honor `prefers-reduced-motion` and throttle off-screen WebGL/canvas loops via `IntersectionObserver` or Page Visibility API to preserve battery and thermal headroom.

---

## 5. Synthetic Verification vs. Field RUM & Architectural Invariants

Synthetic lab audits (Lighthouse CI, bundle-size ratchets) catch regressions deterministically in PR pipelines, whereas **Real User Monitoring (RUM)** via `PerformanceObserver` measures true $\mathcal{P}_{75}$ Core Web Vitals across diverse devices and mobile networks. Both signals reinforce one another.

### Mandatory Engineering Invariants
1. **Bounded Critical JS & Lazy Heavy Subsystems:** Heavy visualization, WebGL, and editor dependencies sit behind async dynamic boundaries, never blocking initial route paint.
2. **Explicit Media & Layout Reservations:** Images, embeds, and async slots declare explicit aspect dimensions to guarantee `CLS <= 0.1`.
3. **Deterministic Unmount & GPU Cleanup:** Timers, observers, network requests, and WebGL buffers are strictly cleaned up on component teardown.
4. **Immutable Asset Caching + Revalidated HTML:** Content-hashed static assets carry `immutable` cache headers while HTML entrypoints revalidate atomically.

### Prohibited Anti-Patterns
- **Render-Blocking Monolithic Bundles:** Shipping megabytes of unsplit vendor JavaScript before rendering primary UI content.
- **Forced Synchronous Layout Loops:** Reading layout geometry inside tight DOM mutation loops causing 60 Hz frame drops.
- **Unbounded DOM Rendering:** Mounting thousands of unvirtualized table rows or chat items in memory.
- **Lab-Only Vanity Scores:** Tuning solely for desktop localhost Lighthouse runs while ignoring $\mathcal{P}_{75}$ mobile RUM latency and INP bottlenecks.

---

## 6. Academic & Primary References

- **Grigorik, I. (2013).** *High Performance Browser Networking: What Every Web Developer Should Know about Networking and Web Performance*. O'Reilly Media. ISBN: `978-1449344764`.
- **W3C Web Performance Working Group.** *Navigation Timing Level 2, Long Tasks API, Largest Contentful Paint (LCP), Event Timing (INP) & Layout Instability API*. W3C Specifications.
- **Google Chrome Web Platform Team (2020–2024).** *Core Web Vitals & The RAIL Performance Model*. `web.dev/vitals`.
