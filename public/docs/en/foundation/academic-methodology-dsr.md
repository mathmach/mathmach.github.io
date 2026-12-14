# Scientific Methodology: Design Science Research (DSR)

This document establishes the epistemological and methodological framework for designing, implementing, and evaluating computational artifacts in software engineering research.

---

## 1. The Design Science Research (DSR) Model

In Information Systems (IS) and Software Engineering research, the behavioral paradigm seeks to explain or predict human and organizational phenomena, whereas **Design Science Research (DSR)** extends human and organizational capabilities through the creation and empirical evaluation of **computational artifacts** (Hevner, March, Park, & Ram, 2004).

This repository structures research work upon the six-stage process model formalized by Peffers, Tuunanen, Rothenberger, and Chatterjee (2007):

```
┌────────────────────────┐   ┌────────────────────────┐   ┌────────────────────────┐
│ 1. Problem Identific.  │──►│ 2. Solution Objectives │──►│ 3. Design & Develop.   │
│ - Define pain point    │   │ - Qualitative reqs     │   │ - Conceptual arch.     │
│ - State-of-art gap     │   │ - Quantitative targets │   │ - DDD & GoF modeling   │
│ - Justify relevance    │   │ - Scope boundaries     │   │ - Construct artifact   │
└────────────────────────┘   └────────────────────────┘   └───────────┬────────────┘
                                                                      │
┌────────────────────────┐   ┌────────────────────────┐   ┌───────────▼────────────┐
│ 6. Communication       │◄──│ 5. Evaluation          │◄──│ 4. Demonstration       │
│ - Academic monograph   │   │ - Performance metrics  │   │ - Proof of Concept     │
│ - Open-source codebase │   │ - Automated test suite │   │ - Target scenario      │
│ - Scientific paper     │   │ - Invariant checks     │   │ - Controlled execution │
└────────────────────────┘   └────────────────────────┘   └────────────────────────┘
```

---

## 2. The Seven Guidelines of Hevner et al. (2004)

Execution of DSR artifacts adheres to seven core guidelines:

1. **Design as an Artifact:**  
   Research must produce a viable computational artifact: constructs (ubiquitous language, nominal types), models (architectural diagrams, domain schemas), methods (algorithms, invariants), or instantiations (executable PoC code).

2. **Problem Relevance:**  
   The artifact must address a verifiable technical or organizational problem left unresolved by existing approaches.

3. **Design Evaluation:**  
   Utility, quality, and efficacy of the artifact must be demonstrated through empirical evaluation methods (automated test suites, static complexity ratchets, benchmark measurements, formal invariant verification).

4. **Research Contributions:**  
   The research must provide verifiable contributions in the design artifact, software engineering foundations, or applied design methodologies.

5. **Research Rigor:**  
   Construction and evaluation rely on formal mathematical reasoning, established software engineering patterns (Clean Architecture, DDD, GoF), and systems theory.

6. **Design as a Search Process:**  
   Discovering an effective design is an iterative heuristic process of evaluating alternatives, quantifying trade-offs, and converging toward defensible architectures.

7. **Communication of Research:**  
   Findings must be reported clearly to both academic audiences (epistemological grounding, reproducible evidence) and engineering practitioners (implementation contracts, operational constraints).

---

## 3. Research Integrity, Reproducibility & AI-Assisted Tooling in DSR

When generative AI assistants or automated coding agents participate in artifact construction, benchmarking, or literature synthesis, research outputs remain subject to formal scientific governance ([`../architecture/agentic-engineering-and-adr-governance.md`](../architecture/agentic-engineering-and-adr-governance.md)):

1. **Human Authorship & Accountability (COPE, 2023; ACM, 2023):** Generative models cannot be listed as authors. Human researchers hold sole responsibility for mathematical correctness, experimental validity, originality, and ethical compliance.
2. **Mandatory Tooling Disclosure (IEEE PSPB §8.2.1.B.10; ACM, 2023):** Monographs, papers, and technical reports must identify any AI system used, describe the scope of assistance (code scaffolding, refactoring, benchmark scripting, or editing), and state the human verification gates applied.
3. **Peer-Review Confidentiality (IEEE PSPB §8.2.1.C):** Reviewers and investigators must not submit unpublished manuscripts, review comments, or restricted datasets to external public model services.
4. **Primary-Source Citation Grounding:** Every reference must be verified directly against primary publisher records (DOI, ISBN, Crossref, IEEE Xplore, ACM DL, ISO catalog); unverified model-generated citations constitute integrity defects.
5. **Reproducibility & Design-Search Traceability:** Exploratory model-assisted spikes must be separated from pinned evaluation environments (locked dependencies, deterministic seeds, automated test runs). Iterative design choices under Guideline 6 (*Design as a Search Process*) are recorded as immutable Architectural Decision Records (ADRs) backed by Pugh/ATAM trade-off matrices.

---

## 4. Academic & Primary References

- **ACM (2023).** *ACM Policy on Authorship*. Association for Computing Machinery. [acm.org/publications/policies/policy-on-authorship](https://www.acm.org/publications/policies/policy-on-authorship).
- **COPE (2023).** *COPE Position Statement: Authorship and AI Tools*. Committee on Publication Ethics. [publicationethics.org/cope-position-statements/ai-author](https://publicationethics.org/cope-position-statements/ai-author).
- **Hevner, A. R., March, S. T., Park, J., & Ram, S. (2004).** *Design Science in Information Systems Research*. MIS Quarterly, 28(1), 75–105. DOI: `10.2307/25148625`.
- **IEEE (2023).** *IEEE Publication Services and Products Board (PSPB) Operations Manual, Sections 8.2.1.B.10 & 8.2.1.C (Guidelines for Artificial Intelligence-Generated Content)*. [journals.ieeeauthorcenter.ieee.org](https://journals.ieeeauthorcenter.ieee.org/become-an-ieee-journal-author/publishing-ethics/guidelines-and-policies/submission-and-peer-review-policies/).
- **Peffers, K., Tuunanen, T., Rothenberger, M. A., & Chatterjee, S. (2007).** *A Design Science Research Methodology for Information Systems Research*. Journal of Management Information Systems, 24(3), 45–77. DOI: `10.2753/MIS0742-1222240302`.
