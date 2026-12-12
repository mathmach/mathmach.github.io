# 🏛️ Matheus Machado Guerzoni Duarte — Resume

> **Website:** [https://mathmach.github.io](https://mathmach.github.io)  
> **Contact:** [matheusmgduarte@outlook.com](mailto:matheusmgduarte@outlook.com) | [LinkedIn](https://linkedin.com/in/matheusmgd) | [GitHub](https://github.com/mathmach)  

---

## 🚀 Overview

This repository serves as the personal portfolio, virtual executive resume, and professional engineering knowledge base of **Matheus Machado Guerzoni Duarte**.

With **over 10+ years of production experience (since 2016)**, Matheus specializes in the architecture, evolution, and support of distributed, mission-critical systems across the **financial, agricultural, and telecommunications** sectors. He has engineered scalable microservices, high-stakes APIs, and geospatial monitoring pipelines for leading institutions, including **Santander LATAM, Banco do Brasil, and Itaú**.

### Key Highlights
- **Production Provenance:** Enterprise delivery across credit ecosystems (Auto financing Santander LATAM), nationwide agricultural risk monitoring (Audsat), and financial market intelligence (Anbima Data).
- **Academic Rigor:** Bachelor's Degree in Information Systems (3,480 curricular hours, FAI — Santa Rita do Sapucaí / "Vale da Eletrônica") and verified certificate in **[CS50x: Introduction to Computer Science (HarvardX)](https://certificates.cs50.io/8639812b-4faf-4f1d-816e-ad4d092a2316.pdf?size=letter)**.
- **Applied Engineering Methodology:** Systems engineering lifecycles (ISO/IEC/IEEE 15288), Clean Architecture & Domain-Driven Design (DDD), Hexagonal Ports & Adapters, 23 GoF design patterns, and asymptotic performance guarantees ($\mathcal{O}(1)/\mathcal{O}(\log n)$, Little's Law, USL).
- **Disciplined AI Integration:** Practical adoption of Generative AI / LLMs grounded in empirical skepticism, live AST symbol inspection, schema validation, and zero fallback debt.

---

## 📚 Architectural Knowledge Base (`docs/`)

The documentation catalog below reflects the concepts, patterns, and principles studied and applied throughout Matheus's academic formation and professional career:

### 🏛️ Architecture & System Design (`docs/architecture/`)
- **[SOLID Design Principles](docs/architecture/solid-design-principles.md):** Mathematical definitions of SRP, OCP, LSP, ISP, and DIP.
- **[GoF Design Patterns](docs/architecture/gof-design-patterns.md):** Complete catalog of 23 classic GoF patterns with canonical architectures and anti-patterns.
- **[Clean Architecture & DDD](docs/architecture/clean-architecture-and-ddd.md):** Concentric layer boundaries, Pure Domain isolation, and Branded Types.
- **[Hexagonal Ports & Adapters](docs/architecture/hexagonal-ports-and-adapters.md):** Inbound/Outbound driver-driven ports, Thin Controllers ($\le 300$ LOC), and isolated testability.
- **[Distributed Systems Theory](docs/architecture/distributed-systems-theory.md):** CAP, PACELC, FLP Impossibility (1985), Lamport Clocks (1978), and the End-to-End Principle (1984).
- **[Distributed Resilience Patterns](docs/architecture/distributed-resilience-patterns.md):** Compensating Sagas, Transactional Outbox, Circuit Breakers, and Idempotency Ledgers.
- **[Database Internals & Transactions](docs/architecture/database-internals-and-transaction-theory.md):** B+ Tree vs. LSM storage engines, ARIES WAL recovery, and ANSI SQL isolation anomalies.
- **[Observability & Evidence-Based Decisions](docs/architecture/observability-and-evidence-based-decisions.md):** OpenTelemetry full-stack instrumentation, 4 Golden Signals, RED/USE methods, quantitative reliability contracts (SLI, SLO & Error Budgets), and blameless post-mortems.
- **[Engineering Quality Invariants](docs/architecture/engineering-quality-and-invariants.md):** Zero Fallback Debt (7 golden rules), Zero Orphan Surfaces, and Cognitive Complexity Ceilings ($\le 15$).
- **[GitFlow & Branching Strategy](docs/architecture/gitflow-and-branching-strategy.md):** Ephemeral branches ($\le 48\text{h}$), Three Concentric Quality Rings (pre-commit, CI, CD), secrets sanitization with Gitleaks, and conventional PR convergence gates.
- **[Automated Testing Strategy](docs/architecture/automated-testing-strategy.md):** Boehm verification vs. validation, testing trophy/pyramid taxonomy (Unit, Integration, E2E), Gerard Meszaros test double taxonomy, hexagonal boundary isolation, and unidirectional coverage ratchets.
- **[Network Security, App Hardening & DLP](docs/architecture/security-network-and-data-protection.md):** Zero Trust Architecture (NIST SP 800-207), Saltzer & Schroeder protection principles, TLS 1.3/mTLS, SSRF egress controls, OWASP ASVS, anti-scraping, KMS Envelope Encryption, PII telemetry scrubbing, and STRIDE threat modeling.
- **[Containers, Docker & Automated CI/CD Infrastructure](docs/architecture/containers-docker-and-cicd-infrastructure.md):** Linux namespaces/cgroups/OverlayFS, hardened non-root multi-stage Docker builds, IaC immutability, SBOM/Cosign supply-chain attestation, Blue-Green/Canary rollouts, and Expand-and-Contract DB migrations.
- **[Scalability & High-Throughput Architecture](docs/architecture/scalability-and-high-throughput-architecture.md):** AKF Scale Cube, stateless scale-out, L4/L7 load balancing (P2C), Consistent Hashing, multi-tier caching with stampede protection, connection pooling, sharding, bounded backpressure, and KEDA/HPA autoscaling.
- **[Frontend Performance & Core Web Vitals](docs/architecture/frontend-performance-and-web-vitals.md):** Critical Rendering Path ($16.67\text{ ms}$ frame budget), Core Web Vitals (LCP, INP, CLS, TTFB), RAIL model, ESM code splitting, immutable asset caching, $\mathcal{O}(k)$ list virtualization, WebGL/GPU disposal, and RUM $\mathcal{P}_{75}$.

### 🔬 Epistemology & Foundations (`docs/foundation/`)
- **[Systems Engineering & Dependability](docs/foundation/systems-engineering-and-dependability.md):** ISO/IEC/IEEE 15288:2023, Boehm V&V formalism (1981), Pugh Selection Matrix, and Avizienis taxonomy.
- **[Computational Complexity & Performance](docs/foundation/computational-complexity-and-performance.md):** Landau Big-O notation (Knuth 1976), Little's Law ($L = \lambda W$), Universal Scalability Law (Gunther USL), and CPU Cache locality.
- **[Design Science Research (DSR)](docs/foundation/academic-methodology-dsr.md):** Peffers 6-stage process model (2007) and Hevner 7 guidelines (2004) for software research artifacts.

---

## 📖 Foundational Study References & Bibliography

Below are the seminal academic papers, books, and international standards that form the foundation of Matheus's continuous studies, university curriculum, and professional practice:

| Author(s) & Year | Title / Work | Domain / Field | Official Source / Reference |
| :--- | :--- | :--- | :--- |
| **Hevner et al. (2004)** | *Design Science in Information Systems Research* | Research Methodology | [MIS Quarterly (DOI: 10.2307/25148625)](https://aisel.aisnet.org/misq/vol28/iss1/6) |
| **Peffers et al. (2007)** | *A Design Science Research Methodology for IS* | Research Methodology | [Journal of MIS (DOI: 10.2753/MIS0742-1222240302)](https://www.tandfonline.com/doi/abs/10.2753/MIS0742-1222240302) |
| **ISO/IEC/IEEE 15288:2023** | *Systems and software engineering — System life cycle processes* | Systems Engineering | [IEEE / ISO (DOI: 10.1109/IEEESTD.2023.10123367)](https://en.wikipedia.org/wiki/ISO/IEC_15288) |
| **Barry W. Boehm (1981)** | *Software Engineering Economics (V&V Formalism)* | Systems Engineering | [Prentice-Hall / Archive.org](https://archive.org/details/softwareengineer0000boeh) |
| **Stuart Pugh (1991)** | *Total Design: Integrated Methods for Successful Product Engineering* | Systems Engineering | [Addison-Wesley / Archive.org](https://archive.org/details/totaldesigninteg0000pugh) |
| **Ludwig von Bertalanffy (1968)** | *General System Theory: Foundations, Development, Applications* | Systems Theory | [George Braziller / Archive.org](https://archive.org/details/generalsystemthe0000bert) |
| **Norbert Wiener (1948)** | *Cybernetics: Or Control and Communication in the Animal and the Machine* | Systems & Cybernetics | [MIT Press / Wikipedia](https://en.wikipedia.org/wiki/Cybernetics:_Or_Control_and_Communication_in_the_Animal_and_the_Machine) |
| **Avizienis et al. (2004)** | *Basic Concepts and Taxonomy of Dependable and Secure Computing* | Reliability & Resilience | [IEEE TDSC (DOI: 10.1109/TDSC.2004.2)](https://doi.org/10.1109/TDSC.2004.2) |
| **Donald E. Knuth (1976)** | *Big Omicron and big Omega and big Theta* | Computational Complexity | [ACM SIGACT (DOI: 10.1145/1008328.1008329)](https://doi.org/10.1145/1008328.1008329) |
| **John D. C. Little (1961)** | *A Proof for the Queuing Formula: L = lambda W* | Queuing Theory | [Operations Research (DOI: 10.1287/opre.9.3.383)](https://doi.org/10.1287/opre.9.3.383) |
| **Gene M. Amdahl (1967)** | *Validity of the Single Processor Approach (Amdahl's Law)* | Concurrency & Parallelism | [AFIPS '67 (DOI: 10.1145/1465482.1465560)](https://doi.org/10.1145/1465482.1465560) |
| **Neil J. Gunther (2008)** | *A General Theory of Computational Scalability (USL)* | Performance & Scalability | [arXiv:0808.1431 (DOI: 10.48550/arXiv.0808.1431)](https://arxiv.org/abs/0808.1431) |
| **Barbara Liskov & J. Wing (1994)** | *A Behavioral Notion of Subtyping (LSP)* | Software Architecture | [ACM TOPLAS (DOI: 10.1145/197320.197383)](https://doi.org/10.1145/197320.197383) |
| **Alistair Cockburn (2005)** | *Hexagonal Architecture (Ports and Adapters)* | Software Architecture | [Alistair Cockburn Series](https://alistair.cockburn.us/hexagonal-architecture/) |
| **Fischer, Lynch, Paterson (1985)**| *Impossibility of Distributed Consensus with One Faulty Process (FLP)* | Distributed Systems | [Journal of the ACM (DOI: 10.1145/3149.214121)](https://doi.org/10.1145/3149.214121) |
| **Leslie Lamport (1978)** | *Time, Clocks, and the Ordering of Events in a Distributed System* | Distributed Systems | [Communications of the ACM (DOI: 10.1145/359545.359563)](https://doi.org/10.1145/359545.359563) |
| **Saltzer, Reed, Clark (1984)** | *End-to-End Arguments in System Design* | Distributed Systems | [ACM TOCS (DOI: 10.1145/357401.357402)](https://doi.org/10.1145/357401.357402) |
| **Daniel J. Abadi (2012)** | *Consistency Tradeoffs in Modern Distributed Database Design (PACELC)*| Distributed Databases | [IEEE Computer (DOI: 10.1109/MC.2012.33)](https://doi.org/10.1109/MC.2012.33) |
| **Garcia-Molina & Salem (1987)** | *Sagas* | Distributed Transactions | [ACM SIGMOD '87 (DOI: 10.1145/38713.38742)](https://doi.org/10.1145/38713.38742) |
| **C. Mohan et al. (1992)** | *ARIES: A Transaction Recovery Method* | Database Internals | [ACM TODS (DOI: 10.1145/128765.128770)](https://doi.org/10.1145/128765.128770) |
| **Edgar F. Codd (1970)** | *A Relational Model of Data for Large Shared Data Banks* | Database Foundations | [Communications of the ACM (DOI: 10.1145/362384.362685)](https://doi.org/10.1145/362384.362685) |
| **Beyer et al. (Google SRE 2016)** | *Site Reliability Engineering: How Google Runs Production Systems* | Systems Reliability & SLOs | [O'Reilly Media (ISBN: 978-1491929124)](https://sre.google/sre-book/table-of-contents/) |
| **Sigelman et al. (Google Dapper 2010)** | *Dapper, a Large-Scale Distributed Systems Tracing Infrastructure* | Distributed Observability | [Google Technical Report](https://research.google/pubs/pub36356/) |
| **Tom Wilkie (2017)** | *The RED Method: How to Instrument Your Services* | Telemetry Architecture | [Microservices Practitioner Summit](https://grafana.com/blog/2018/08/02/the-red-method-how-to-instrument-your-services/) |
| **Vincent Driessen (2010)** | *A successful Git branching model (GitFlow)* | Version Control & Branching | [nvie.com](https://nvie.com/posts/a-successful-git-branching-model/) |
| **Tom Preston-Werner (2013)** | *Semantic Versioning 2.0.0 (SemVer Specification)* | Release Engineering | [semver.org](https://semver.org/spec/v2.0.0.html) |
| **Brun et al. (2011)** | *Proactive Detection of Collaboration Conflicts* | Empirical Software Engineering | [ACM SIGSOFT ESEC/FSE (DOI: 10.1145/2025113.2025139)](https://doi.org/10.1145/2025113.2025139) |
| **Mike Cohn (2009)** | *Succeeding with Agile: Software Development Using Scrum (The Test Pyramid)* | Verification Architecture | [Mountain Goat / Martin Fowler](https://martinfowler.com/bliki/TestPyramid.html) |
| **Gerard Meszaros (2007)** | *xUnit Test Patterns: Refactoring Test Code (Test Doubles Taxonomy)* | Software Verification & Testing | [Addison-Wesley (ISBN: 978-0131495050)](https://martinfowler.com/books/meszaros.html) |
| **Saltzer & Schroeder (1975)** | *The Protection of Information in Computer Systems* | Computer & Network Security | [Proceedings of the IEEE (DOI: 10.1109/PROC.1975.9939)](https://doi.org/10.1109/PROC.1975.9939) |
| **Rose et al. / NIST SP 800-207 (2020)** | *Zero Trust Architecture* | Network & Identity Security | [NIST (DOI: 10.6028/NIST.SP.800-207)](https://doi.org/10.6028/NIST.SP.800-207) |
| **Humble & Farley (2010)** | *Continuous Delivery: Reliable Software Releases* | Automated CI/CD & Release Engineering | [Addison-Wesley (ISBN: 978-0321601919)](https://continuousdelivery.com/) |
| **Forsgren, Humble & Kim (2018)** | *Accelerate: The Science of Lean Software and DevOps* | DevOps & DORA Delivery Performance | [IT Revolution (ISBN: 978-1942788331)](https://itrevolution.com/product/accelerate/) |
| **Burns et al. (2016)** | *Borg, Omega, and Kubernetes* | Container Orchestration & Clusters | [ACM Queue (DOI: 10.1145/2898442)](https://doi.org/10.1145/2898442) |
| **Karger et al. (1997)** | *Consistent Hashing and Random Trees* | Distributed Caching & Load Balancing | [ACM STOC '97 (DOI: 10.1145/258533.258660)](https://doi.org/10.1145/258533.258660) |
| **Martin Kleppmann (2017)** | *Designing Data-Intensive Applications* | Scalable Storage & Distributed Data | [O'Reilly Media (ISBN: 978-1449373320)](https://dataintensive.net/) |
| **Ilya Grigorik (2013)** | *High Performance Browser Networking* | Web Performance & Network Protocols | [O'Reilly Media (ISBN: 978-1449344764)](https://hpbn.co/) |
| **W3C Web Performance WG** | *Navigation Timing, LCP, INP & Layout Instability Specs* | Core Web Vitals & Browser Telemetry | [W3C / web.dev/vitals](https://web.dev/articles/vitals) |


---

## 📄 License

© 2026 Matheus Machado Guerzoni Duarte. Released under the MIT License.
