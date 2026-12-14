# Software Architecture & Systems Engineering Knowledge Base

Live Interactive Portal & Virtual Resume: **[https://mathmach.github.io](https://mathmach.github.io)**  
Maintained by: **Matheus Machado Guerzoni Duarte**

This knowledge base compiles the software architecture, distributed systems resilience, and computer science foundations that Matheus Machado Guerzoni Duarte studies, applies, and evolves throughout his engineering career. Every principle is grounded in primary literature and validated against official academic DOIs and primary sources.

---

## 1. Scientific Foundations & Epistemology (`docs/foundation/`)

- **[Scientific Methodology: Design Science Research (DSR)](foundation/academic-methodology-dsr.md):**  
  The 6-stage process model by Peffers et al. (2007), the 7 guidelines by Hevner et al. (2004), and formal ACM/IEEE/COPE research provenance, reproducibility, and AI-tooling disclosure standards for computational artifacts.

- **[General Systems Theory & Engineering Pillars](foundation/systems-theory-and-pillars.md):**  
  Systemic foundations by Bertalanffy and Wiener (socio-technical systems, entropy vs. negentropy, cybernetic feedback loops) and the 6 curricular pillars of software systems (ISO 29148 Requirements, Clean Architecture, Distributed Systems, HCI, Governance, and ISO 25010 Quality Model).

- **[Computational Complexity & Algorithmic Performance](foundation/computational-complexity-and-performance.md):**  
  Landau asymptotic notations ($\mathcal{O}, \Omega, \Theta$), the logarithmic scalability paradigm ($\mathcal{O}(\log n)$), Master Theorem for divide-and-conquer, Little's Law ($L = \lambda W$), Amdahl's Law, Gunther's Universal Scalability Law (USL), and mechanical sympathy (CPU cache lines, memory hierarchy latencies, Data-Oriented Design).

- **[Systems Engineering, Dependability & Lifecycles](foundation/systems-engineering-and-dependability.md):**  
  ISO/IEC/IEEE 15288 technical life cycle processes, INCOSE systems engineering guidelines, Boehm's Verification vs. Validation (V&V), Avizienis's dependability taxonomy (Fault $\to$ Error $\to$ Failure), quantitative availability mathematics ($A = \frac{\text{MTBF}}{\text{MTBF} + \text{MTTR}}$), and Pugh multi-criteria trade-off matrices.

---

## 2. Software Architecture & Design Patterns (`docs/architecture/`)

- **[Clean Architecture & Domain-Driven Design (DDD)](architecture/clean-architecture-and-ddd.md):**  
  The unidirectional dependency rule, isolation of the Pure Domain Kernel without framework dependencies, Application Use Cases, and elimination of primitive obsession via nominal *Branded Types*.

- **[SOLID Design Principles Handbook](architecture/solid-design-principles.md):**  
  The 5 foundational principles (Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion) formalizing architectural cohesion, behavioral subtyping, role interfaces, and Inversion of Control (IoC).

- **[GoF Design Patterns Handbook](architecture/gof-design-patterns.md):**  
  Complete catalog of all 23 classic patterns (Gamma et al., 1994) applied to modern software architecture, detailing mandatory architectural use cases and strict prohibitions.

- **[Distributed Systems & Resilience Patterns](architecture/distributed-resilience-patterns.md):**  
  Saga Orchestration with compensating actions (Garcia-Molina), Transactional Outbox (dual-write prevention), Idempotent Consumer, Circuit Breaker (Nygard), Bulkhead, Two-Phase Resource Reservation (Hold & Settle), and Anti-Corruption Layer (ACL).

- **[Theoretical Foundations of Distributed Systems](architecture/distributed-systems-theory.md):**  
  The 8 Fallacies of Distributed Computing (Deutsch/Gosling), Brewer's CAP Theorem & Abadi's PACELC Theorem, Fischer-Lynch-Paterson (FLP) impossibility result, Lamport Logical Timestamps, Vector Clocks for true concurrency detection, and Saltzer's End-to-End Principle.

- **[Hexagonal Architecture: Ports, Adapters & Contracts](architecture/hexagonal-ports-and-adapters.md):**  
  The Ports and Adapters architectural model (Cockburn), Inbound Primary Adapters (Thin Controllers $\le 300\text{ LOC}$), Outbound Secondary Adapters (Dependency Inversion), and Contract-First multi-protocol API design.

- **[Relational Persistence, CAS Storage & Lifecycles](architecture/persistence-and-cas-storage.md):**  
  Normalized relational data modeling versus the monolithic JSON blob anti-pattern, Content-Addressable Storage (CAS) via cryptographic SHA-256 digests, 3-Tier Storage Lifecycle (`scratch/`, `vault/`, `releases/`), and Optimistic Concurrency Control (OCC).

- **[Database Internals, Storage Engines & Transaction Theory](architecture/database-internals-and-transaction-theory.md):**  
  Storage engine internals (B+ Trees vs. LSM-Trees), the RUM Conjecture (Read, Update, Memory trade-off), formal ACID properties, Write-Ahead Logging (WAL) with ARIES recovery, ANSI/Berenson transaction isolation anomaly taxonomy (Write Skew, Phantom Reads), and Codd's Relational Normal Forms (1NF through BCNF).

- **[Observability, Distributed Telemetry & Evidence-Based Decisions](architecture/observability-and-evidence-based-decisions.md):**  
  Full-stack OpenTelemetry instrumentation, W3C Trace Context propagation, Google's 4 Golden Signals, RED and USE methods, Tail-based sampling, quantitative reliability contracts (SLI, SLO & Error Budget depletion policies), automated canary divergence gates, empirical ADRs (Nygard), and blameless post-mortems.

- **[Engineering Quality Invariants & Quality Ratchets](architecture/engineering-quality-and-invariants.md):**  
  Mandatory automated code quality standards: Zero Comments in Code, Zero Fallback Debt (7 golden rules), Zero Orphan Surfaces, Cognitive Complexity Ceilings ($\le 15$), and Unidirectional Coverage Floors.
- **[GitFlow & Modern Branching Strategy](architecture/gitflow-and-branching-strategy.md):**  
  Branching topologies, ephemeral feature branches ($\le 48\text{h}$), three concentric quality rings (pre-commit, CI, CD), secrets sanitization with Gitleaks, and conventional PR convergence gates.
- **[Automated Testing Strategy & Verification Architecture](architecture/automated-testing-strategy.md):**  
  Pressman's 4-level Testing Spiral (Unit, Integration, Validation, System), Boehm verification vs. validation, ISO/IEC/IEEE 29119, Testing Trophy/Pyramid taxonomy, Myers white/black-box design techniques, Load/Stress/Spike/Soak workload testing, Regression, Consumer-Driven Contracts, Mutation Testing, WCAG 2.2 accessibility, Gerard Meszaros test doubles, and unidirectional coverage ratchets.
- **[Network Security, Application Hardening & Data Leak Prevention](architecture/security-network-and-data-protection.md):**  
  Zero Trust Architecture (NIST SP 800-207), Saltzer & Schroeder principles, TLS 1.3/mTLS (SPIFFE), micro-segmentation & SSRF egress blocks, OWASP ASVS, anti-scraping defenses, Envelope Encryption (KMS/DEK), telemetry PII scrubbing, LGPD/GDPR, and STRIDE threat modeling.
- **[Containers, Docker Infrastructure & Automated CI/CD Delivery](architecture/containers-docker-and-cicd-infrastructure.md):**  
  Linux namespaces/cgroups/OverlayFS primitives, hardened multi-stage non-root Dockerfiles, graceful `SIGTERM` draining, Twelve-Factor parity, Kubernetes probes/PDBs, declarative IaC, SBOM/Cosign attestation, Blue-Green/Canary/Feature-Flag deployments, and Expand-and-Contract zero-downtime DB migrations.
- **[Scalability & High-Throughput Systems Architecture](architecture/scalability-and-high-throughput-architecture.md):**  
  AKF Scale Cube & stateless compute bounds (Little's Law & Gunther USL), L4/L7 load balancing (P2C), Consistent Hashing with virtual nodes, multi-tier caching & stampede/penetration guards, transaction connection pooling, read replicas/sharding, bounded backpressure, and KEDA/HPA autoscaling.
- **[Frontend Performance, Critical Rendering Path & Core Web Vitals](architecture/frontend-performance-and-web-vitals.md):**  
  Browser Critical Rendering Path ($16.67\text{ ms}$ frame budget), Long Task elimination, Core Web Vitals ($\text{LCP}, \text{INP}, \text{CLS}, \text{TTFB}$), RAIL model, ESM code splitting, immutable content-hashed caching, $\mathcal{O}(k)$ list virtualization, GPU cleanup, and RUM $\mathcal{P}_{75}$ verification.
- **[AI-Assisted Software Engineering, ADR Governance & Research Rigor](architecture/agentic-engineering-and-adr-governance.md):**  
  Deterministic verification oracles over stochastic code synthesis (Pearce 2022, Perry 2023, Barke 2023), immutable append-only ADRs (Nygard, MADR, ISO/IEC/IEEE 42010:2022, ATAM, Pugh), documentation prose discipline, and ACM/IEEE/COPE academic provenance.

---

## Documentation Directory Map

```
docs/
├── foundation/
│   ├── academic-methodology-dsr.md                 # DSR Methodology (Peffers et al. / Hevner et al.)
│   ├── systems-theory-and-pillars.md               # General Systems Theory & 6 Engineering Pillars
│   ├── computational-complexity-and-performance.md # Big-O, Log N, Little's Law, Amdahl, USL & Cache Locality
│   └── systems-engineering-and-dependability.md    # ISO 15288 Lifecycles, Avizienis Dependability & V&V
├── architecture/
│   ├── clean-architecture-and-ddd.md               # Concentric Layers, Dependency Rules & Branded Types
│   ├── solid-design-principles.md                  # 5 SOLID Principles (SRP, OCP, LSP, ISP, DIP)
│   ├── gof-design-patterns.md                      # 23 GoF Patterns (Creational, Structural, Behavioral)
│   ├── distributed-resilience-patterns.md          # Sagas, Outbox, Circuit Breakers, Idempotency & Hold/Settle
│   ├── distributed-systems-theory.md               # CAP, PACELC, FLP, 8 Fallacies, Vector Clocks & End-to-End
│   ├── hexagonal-ports-and-adapters.md             # Inbound/Outbound Ports, Thin Controllers & Multi-Protocol
│   ├── persistence-and-cas-storage.md              # Relational Normalization, CAS SHA-256 & Concurrency (OCC)
│   ├── database-internals-and-transaction-theory.md# B+Tree vs LSM, RUM Conjecture, Isolation Anomalies & ARIES
│   ├── observability-and-evidence-based-decisions.md # OpenTelemetry, 4 Golden Signals, RED/USE, SLOs & Canary
│   ├── engineering-quality-and-invariants.md       # Quality Ratchets, Zero Fallback Debt & Complexity Ceilings
│   ├── gitflow-and-branching-strategy.md           # Branching Topologies, 3 Quality Rings & Gitleaks
│   ├── automated-testing-strategy.md               # Pressman 4-Level Spiral, Verification Trophy, ISO 29119 & Ratchets
│   ├── security-network-and-data-protection.md     # Zero Trust, TLS/mTLS, OWASP ASVS, DLP & Envelope Encryption
│   ├── containers-docker-and-cicd-infrastructure.md# OCI/Docker Hardening, IaC, CI/CD & Expand-Contract Deploys
│   ├── scalability-and-high-throughput-architecture.md # Consistent Hashing, Caching, Sharding & Autoscaling
│   ├── frontend-performance-and-web-vitals.md    # CRP, Core Web Vitals (LCP/INP/CLS), Code Splitting & RUM
│   └── agentic-engineering-and-adr-governance.md # AI Oracles, MADR/ISO 42010 ADRs & ACM/IEEE/COPE Rigor
└── README.md                                       # Master Architecture & Scientific Portal
```


