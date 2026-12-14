# AI-Assisted Software Engineering, ADR Governance & Research Rigor

## Deterministic Verification Oracles, Architectural Decision Records (Nygard / MADR / ISO 42010), Empirical Controls & Academic Provenance

This document specifies the engineering controls, decision governance, and academic provenance requirements for software repositories built with generative AI assistance. It pairs stochastic synthesis with deterministic verification oracles, immutable Architectural Decision Records (ADRs), and scientific attribution rules.

---

## 1. Socio-Technical Control of Stochastic Code Synthesis

Empirical software security studies establish two baseline risks in code produced by Large Language Models (LLMs):

1. **Defect and Vulnerability Prevalence:** Pearce et al. (2022) found that roughly $40\%$ of code completions generated across security-sensitive CWE scenarios contained exploitable vulnerabilities (such as SQL injection, path traversal, and hardcoded credentials).
2. **False Confidence Bias:** Perry et al. (2023) observed in controlled user studies that engineers using AI coding assistants produced significantly more insecure code while reporting higher confidence that their implementations were secure.
3. **Dual Interaction Modes:** Barke, James, and Polikarpova (2023) classified developer interaction with code-generating models into two distinct modes: **acceleration** (completing known structures rapidly) and **exploration** (evaluating unfamiliar APIs or design alternatives).

Unchecked generative output maps directly to the **Avizienis Dependability Chain** ([`../foundation/systems-engineering-and-dependability.md`](../foundation/systems-engineering-and-dependability.md)): a plausible model hallucination or omitted boundary check enters the codebase as a **Fault**, activates during execution as an invalid internal **Error**, and propagates across interfaces as an observable **Failure**. Under General Systems Theory ([`../foundation/systems-theory-and-pillars.md`](../foundation/systems-theory-and-pillars.md)), automated verification gates inject **negentropy** into this stochastic generation loop:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    Specification, Constraints & ADRs                    │
│       (ISO 29148 Reqs, Pure Domain Rules, Existing AST Contracts)       │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                   Stochastic Synthesis (Human + LLM)                    │
│        Acceleration (Known Patterns) / Exploration (Alternatives)       │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Deterministic Verification Oracles                   │
│  1. AST & Symbol Grounding      4. Complexity (<= 15) & Clone Ceilings  │
│  2. Compiler & Runtime Schemas  5. SAST, Gitleaks & OWASP ASVS Scans    │
│  3. Pressman 4-Level Tests      6. Orphan-Surface & Diff Bounds (<=400) │
└────────────────────┬──────────────────────────────────┬─────────────────┘
                     │ Fail (Diagnostic Feedback)       │ All Gates Pass
                     └──────────────┐                   ▼
                                    │     ┌───────────────────────────────┐
                                    │     │   Human Review & Accountability│
                                    │     │ (Sign-Off, ADR Append, Merge) │
                                    │     └───────────────────────────────┘
                                    │
                                    └───► Reject / Refine Synthesis
```

---

## 2. Deterministic Verification Oracles & Operational Controls

Generative tools operate strictly as unprivileged proposers. No generated code enters mainline branches without passing six deterministic verification layers:

| Control Layer | Verification Mechanism | Defect Class Neutralized | Canonical Cross-Reference |
| :--- | :--- | :--- | :--- |
| **1. AST & Symbol Grounding** | Inspect live declarations, parameter types, exports, and call sites before editing. | Fabricated APIs, wrong signatures, partial renames with leftover callers. | `ck-*` AST inspection tooling |
| **2. Static Types & Contract Schemas** | Strict compiler typechecking paired with fail-closed boundary validation (`Zod` / JSON Schema). | Silent fallback debt, untyped payloads, implicit coercion bugs. | [`engineering-quality-and-invariants.md`](./engineering-quality-and-invariants.md) |
| **3. Multi-Level Automated Testing** | TDD and Pressman 4-level spiral suites (Unit, Integration, Validation, System). | Logic regressions, contract drift, unverified requirements. | [`automated-testing-strategy.md`](./automated-testing-strategy.md) |
| **4. Structural & Complexity Gates** | Cognitive complexity ceiling ($\le 15$), zero Type-1/Type-2 clones, dead-code/orphan scanners. | Monolithic generated functions, duplicated business rules, unused exports. | [`engineering-quality-and-invariants.md`](./engineering-quality-and-invariants.md) |
| **5. Security & Secret Scanning** | SAST, `gitleaks` full-history scan, OWASP ASVS checks, fail-closed authZ guards. | CWE vulnerabilities observed by Pearce (2022) and Perry (2023), leaked tokens. | [`security-network-and-data-protection.md`](./security-network-and-data-protection.md) |
| **6. Bounded Diffs & Human Sign-Off** | PRs capped at $\le 400\text{ LOC}$, complete single-pass delivery without placeholders, explicit reviewer audit. | Unreviewed large-batch diffs, truncated stubs (`TODO`), accountability dilution. | [`gitflow-and-branching-strategy.md`](./gitflow-and-branching-strategy.md) |

---

## 3. Architectural Decision Records (ADRs) & Formal Trade-Off Analysis

Grounded in **ISO/IEC/IEEE 42010:2022** (architecture rationale), **Tyree & Akerman (2005)**, **Nygard (2011)**, **MADR (Kopp, Armbruster, & Zimmermann, 2018)**, and **ATAM (Kazman, Klein, & Clements, 2000)**, significant structural choices require version-controlled **Architectural Decision Records** (`docs/adr/NNNN-short-title.md`).

### 3.1 ADRs as Persistent Cross-Session Memory
Stateless AI sessions and contributor handoffs lose oral context. Without versioned ADRs, subsequent sessions repeatedly propose already-rejected libraries, storage engines, or dependency shortcuts. Versioned ADRs bind human engineers and coding assistants to explicit architectural rationale, constraints, and accepted trade-offs across time.

### 3.2 Immutable Append-Only ADR Lifecycle
Accepted ADRs are immutable historical records. When empirical telemetry, scale bounds, or business requirements invalidate an existing decision, engineers never rewrite past records in place; they append a new numbered ADR (`Superseded by ADR-XXXX`):

```
  [ Proposed ] ──► [ Accepted ] ──► [ Deprecated ]
       │                 │
       │                 └──► [ Superseded by ADR-XXXX ]
       ▼
  [ Rejected ]
```

### 3.3 Canonical MADR / Nygard Schema

| ADR Field | Required Content | Engineering Method / Standard |
| :--- | :--- | :--- |
| **Title & ID** | Sequential number and concise noun phrase (`ADR-0014: Transactional Outbox for Billing Events`). | Nygard (2011) |
| **Status & Date** | Lifecycle state (`Proposed`, `Accepted`, `Rejected`, `Deprecated`, `Superseded by ADR-YYYY`) and ISO-8601 date. | Nygard (2011) / MADR |
| **Context & Empirical Drivers** | Technical constraints, measured bottlenecks ($\mathcal{P}_{99}$ latency, Little's Law queue depth, fault counts), and business drivers. | ISO/IEC/IEEE 42010:2022 |
| **Decision Drivers (Quality Attributes)** | Explicit **ISO/IEC 25010** attributes and **ATAM** sensitivity or trade-off points governing selection. | Kazman et al. (2000, ATAM) |
| **Considered Options** | Minimum of two viable alternatives evaluated quantitatively via **Weighted Pugh Matrix** and **Pareto Frontier** bounds. | [`../foundation/systems-engineering-and-dependability.md`](../foundation/systems-engineering-and-dependability.md) |
| **Chosen Option & Rationale** | Selected architecture, concrete boundary rules, and interface contracts justifying the trade-off. | Tyree & Akerman (2005) |
| **Consequences & Rollback Plan** | Positive guarantees, operational overhead, N-1 migration constraints, and explicit reversal path. | MADR (Kopp et al., 2018) |
| **Verification Evidence** | Executable tests, benchmarks, canary divergence thresholds, or static gates proving compliance. | [`observability-and-evidence-based-decisions.md`](./observability-and-evidence-based-decisions.md) |

### 3.4 Mandatory ADR Trigger Criteria
Author an ADR whenever a change introduces:
1. A new external dependency, database engine, cache tier, message broker, or communication protocol.
2. A change to layer boundaries, hexagonal ports, or public API versioning contracts.
3. A modification to authentication, authorization, cryptography, or network trust perimeters.
4. A consistency, availability, or latency trade-off under CAP/PACELC or USL scaling bounds.
5. An intentional reversal or superseding of an accepted ADR.

---

## 4. Academic Research Integration & Epistemic Provenance

When AI-assisted coding and synthesis tools support academic monographs, benchmarks, or **Design Science Research (DSR)** artifacts ([`../foundation/academic-methodology-dsr.md`](../foundation/academic-methodology-dsr.md)), workflows must satisfy formal scholarly integrity rules:

1. **Human Authorship & Sole Accountability (COPE, 2023; ACM, 2023):** Generative models and automated agents cannot be listed as co-authors because they cannot hold legal, ethical, or scientific responsibility. Human authors bear full accountability for correctness, originality, and validity.
2. **Mandatory Tooling Disclosure (IEEE PSPB §8.2.1.B.10; ACM, 2023):** Research papers, theses, and technical reports must disclose the model name/version, the scope of assistance (code scaffolding, refactoring, statistical script generation, or prose editing), and the human verification steps performed in the Methods or Acknowledgments section.
3. **Peer-Review & Dataset Confidentiality (IEEE PSPB §8.2.1.C):** Reviewers and researchers must not upload unpublished manuscripts, blind peer-review artifacts, or restricted research datasets to external public model endpoints.
4. **Primary-Source Citation Verification:** Generative models frequently synthesize plausible but non-existent DOIs, ISBNs, or author attributions. Every citation in research documentation must be resolved and verified directly against primary publisher registries (DOI, Crossref, IEEE Xplore, ACM DL, ISO catalog) prior to inclusion.
5. **Deterministic Experimental Reproducibility:** Exploratory LLM prototyping must remain strictly isolated from formal evaluation runs. Published empirical evaluations require pinned toolchains, lockfiles, deterministic random seeds, versioned benchmark scripts, and immutable ADRs documenting design iterations under Hevner's Guideline 6 (*Design as a Search Process*).

---

## 5. Mandatory Invariants, Documentation Tone & Prohibited Anti-Patterns

### Mandatory Engineering Invariants
1. **Verified Acceptance Only:** Every AI-assisted diff passes AST symbol verification, static typing, complexity ceilings, security scans, and automated tests before review.
2. **Traceable Architecture Decisions:** Significant structural changes carry an immutable ADR linking drivers, Pugh/ATAM trade-offs, and verification criteria.
3. **Grounded Academic Attribution:** Every citation cites a verified primary source, and research artifacts disclose generative tool usage under COPE, ACM, and IEEE guidelines.
4. **Documentation Tone & Technical Prose Invariant:** Technical specifications and architectural docs use objective, concise IEEE/ACM/RFC prose. Decorative heading emojis, inflated marketing qualifiers, negative-parallelism clichés, prose em-dashes, and unverified claims are excluded from documentation because they obscure technical precision and signal unreviewed generated text.

### Prohibited Anti-Patterns
- **Unverified Code Acceptance:** Merging generated functions without confirming referenced symbols, error paths, or test coverage.
- **Silent Architecture Drift:** Introducing new frameworks, queues, or storage coupling across sessions without an ADR, causing repeated architectural reversals.
- **Fabricated or Unchecked Citations:** Copying model-generated paper titles, years, DOIs, or quotes without primary-source lookup.
- **Confidential Manuscript Exposure:** Pasting unpublished peer-review text or proprietary data into unapproved external LLM interfaces.
- **Inflated Prose in Technical Documentation:** Replacing concrete metrics, invariants, and architectural bounds with rhetorical adjectives or generic template phrasing.

---

## 6. Academic & Primary References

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
