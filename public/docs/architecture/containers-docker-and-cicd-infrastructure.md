# 🐳 Containers, Docker Infrastructure & Automated CI/CD Delivery

This document establishes the containerization engineering standards, Linux isolation primitives, Infrastructure as Code (IaC) immutability rules, and automated CI/CD release pipelines required for deterministic, zero-downtime production delivery.

---

## 1. Linux Container Primitives & OCI Architecture

Containers are not lightweight virtual machines; they are **isolated Linux processes** governed directly by the host kernel and packaged under the **Open Container Initiative (OCI)** Image and Runtime specifications. Understanding kernel boundaries prevents subtle resource starvation, signal drops, and privilege-escalation flaws.

```
+------------------------------------------------------------------------------+
|                       OCI Container Isolation Boundary                       |
|                                                                              |
|  [ Process: node / java (Non-Root UID 10001) ]                               |
|     |-- Namespaces (Visibility): pid, net, mnt, uts, ipc, user, cgroup       |
|     |-- cgroups v2 (Quotas):     CPU shares/throttling, RAM ceiling, PID max |
|     +-- Capabilities & Seccomp:  --cap-drop=ALL, filtered syscalls           |
|                                                                              |
|  OverlayFS Union Filesystem:                                                 |
|     [ Read-Only Upper / Tmpfs ]  <-- Ephemeral writable mount (/tmp only)    |
|     [ Read-Only Image Layer 3 ]  <-- Compiled dist/ or .jar artifact         |
|     [ Read-Only Image Layer 2 ]  <-- Production runtime dependencies         |
|     [ Read-Only Base Layer  1 ]  <-- Minimal / Distroless OS userland        |
+------------------------------------------------------------------------------+
|                            Shared Host Linux Kernel                          |
+------------------------------------------------------------------------------+
```

- **Namespaces (Isolation of Visibility):** Isolate process trees (`pid`), network interfaces and routing tables (`net`), filesystem mounts (`mnt`), hostnames (`uts`), inter-process communication (`ipc`), and UID/GID mappings (`user`).
- **Control Groups (`cgroups v2`):** Enforce strict hardware resource budgets (CPU quotas, hard memory ceilings preventing host OOM-killer cascades, and PID limits preventing fork bombs) across co-located workloads ("noisy neighbor" prevention).
- **OverlayFS (Copy-on-Write Layers):** Stacks immutable read-only image layers beneath a thin ephemeral writable layer, enabling rapid container startup and cryptographic layer deduplication across registries.

---

## 2. Production Dockerfile Engineering & Container Hardening

### 2.1 Multi-Stage Builds & Layer Determinism
Production images must strictly separate **build-time toolchains** (compilers, package managers, devDependencies, Git metadata) from the **runtime artifact**:
1. **Builder Stage:** Installs full dependencies deterministically (`npm ci` / `mvn dependency:go-offline`), compiles source code, and prunes development packages.
2. **Runtime Stage:** Copies only compiled artifacts into a minimal base (`alpine` or `distroless`), eliminating shells, `curl`, compilers, and unnecessary attack surface.
3. **Cache Layer Ordering:** Copy dependency lockfiles (`package.json`, `package-lock.json`) and install dependencies *before* copying volatile `src/` files so source edits never invalidate dependency cache layers.
4. **Strict `.dockerignore` Hygiene:** Exclude `.git`, `.env*`, `node_modules`, test fixtures, and local caches from the Docker build context.

### 2.2 Hardening & Graceful Lifecycle Contracts
- **Non-Root Execution & Least Capabilities:** Create and switch to an unprivileged `USER`, run with a read-only root filesystem (`--read-only` + bounded `tmpfs` at `/tmp`), and drop all Linux kernel capabilities (`--cap-drop=ALL`).
- **Digest Pinning:** Production manifests reference base and runtime images by immutable cryptographic digest (`@sha256:...`), never mutable tags like `:latest`.
- **PID 1 & Graceful Shutdown (`SIGTERM`):** Processes running as PID 1 do not receive default kernel signal handlers unless explicitly registered or proxied via an init shim (`tini` / exec-form `ENTRYPOINT ["node", "dist/server.js"]`, never shell-form `CMD npm start`). On `SIGTERM`, the service immediately fails its readiness probe, stops accepting new connections, and drains in-flight requests/transactions before exiting `0`.

```dockerfile
FROM node:22-alpine@sha256:0000000000000000000000000000000000000000000000000000000000000000 AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM gcr.io/distroless/nodejs22-debian12:nonroot@sha256:0000000000000000000000000000000000000000000000000000000000000000 AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder --chown=nonroot:nonroot /app/package.json ./
COPY --from=builder --chown=nonroot:nonroot /app/node_modules ./node_modules
COPY --from=builder --chown=nonroot:nonroot /app/dist ./dist
USER nonroot
EXPOSE 8080
CMD ["dist/server.js"]
```

---

## 3. Dev/Prod Parity, Orchestration & Immutable Infrastructure (IaC)

### 3.1 Twelve-Factor Environment Parity
Per the **Twelve-Factor App**, development, staging, and production environments must minimize divergence across time, personnel, and tooling:
- **Docker Compose for Local Parity:** Replicates exact database engines, message brokers, cache versions, and network topologies locally with healthcheck dependencies (`condition: service_healthy`) and bind-mounted configuration.
- **Strict Config Externalization:** Binaries remain 100% identical across environments; environment-specific bindings (DB hosts, pool sizes, feature flags) are injected strictly via validated environment schemas or mounted secret stores at runtime.

### 3.2 Container Orchestration Contracts (Kubernetes / ECS)
Production orchestrators manage container lifecycle through deterministic health contracts and resource scheduling (Burns et al., 2016):
- **`startupProbe`:** Protects slow-initializing runtimes (e.g., JVM warm-up, cache preloading) from premature restart loops.
- **`readinessProbe`:** Controls load balancer traffic routing; fails during dependency isolation or graceful `SIGTERM` shutdown without killing the pod.
- **`livenessProbe`:** Detects deadlocked event loops or frozen processes to trigger deterministic self-healing restarts.
- **`requests` vs. `limits` & PDBs:** Set explicit CPU/memory reservations to guarantee scheduler QoS (`Guaranteed` or `Burstable`) alongside **Pod Disruption Budgets (PDB)** and anti-affinity rules across Availability Zones to survive voluntary node drains.

### 3.3 Declarative Infrastructure as Code (IaC)
Following **Kief Morris (2020)**, manual console provisioning ("ClickOps") and mutable "snowflake servers" patched over SSH are prohibited:
- **Declarative Provisioning:** VPC networks, security groups, managed databases, IAM policies, and clusters are declared in versioned IaC modules (Terraform / OpenTofu), reviewed via Pull Requests with `plan` diffs before `apply`.
- **Immutable Compute & Drift Detection:** Rather than mutating running hosts in place, updates bake new machine/container images and replace nodes atomically; scheduled drift checks reconcile any unauthorized out-of-band cloud state mutations.

---

## 4. Automated CI/CD Pipelines & Zero-Downtime Deployment Strategies

Following **Humble & Farley (2010)** and **Forsgren, Humble & Kim (2018 — *Accelerate*)**, deployment pipelines enforce **build-once, promote-everywhere** immutability. Artifacts compiled in CI are signed and promoted through environments without recompilation.

```
[Git Push/PR] -> [Quality Gates: Lint, Typecheck, Tests, Gitleaks]
                        |
                        v
                 [Multi-Stage OCI Build]
                        |
                        v
                 [SBOM + CVE Scan (Trivy) + Cosign Signature]
                        |
                        v
                 [Immutable Registry (@sha256 Digest)]
                        |
          +-------------+-------------+
          v                           v
    [Staging Deploy]           [Prod Release Gate]
    (Smoke + E2E)              (Blue-Green / Canary + SLO Guard)
```

### 4.1 Supply-Chain Attestation & Security Gates
- Every container image generates a **Software Bill of Materials (SBOM)** (SPDX / CycloneDX), undergoes automated OS/library CVE scanning (blocking critical/high unpatched vulnerabilities), and receives cryptographic provenance signing (Sigstore/Cosign) aligned with **SLSA** integrity guarantees before registry promotion.

### 4.2 Deployment Strategy Comparison

| Strategy | Traffic Shifting Mechanism | Rollback Speed | Infrastructure Cost | Primary Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **Rolling Update** | Gradual pod/instance replacement respecting `maxUnavailable=0` | Moderate (re-roll previous digest) | $1\times$ baseline (+ surge) | Stateless APIs with backward-compatible contracts. |
| **Blue-Green** | Dual identical fleets; atomic LB/DNS router flip | Instantaneous (router switch back) | $2\times$ peak during switchover | High-stakes releases requiring instant cutover/revert. |
| **Canary Release** | Progressive traffic split ($1\% \to 5\% \to 25\% \to 100\%$) gated by SLO metrics | Instantaneous (drain canary weight to $0\%$) | $1.05\times$ during evaluation | Catching tail-latency regressions via statistical divergence. |
| **Feature Flags** | Decouples code *deployment* from feature *release* via runtime evaluation | Sub-second (dynamic flag toggle) | Negligible | Progressive rollouts, dark launches, instant kill-switches. |

### 4.3 Zero-Downtime Database Migrations (Expand-and-Contract)
During rolling or canary deployments, `v1` and `v2` application replicas execute concurrently against the same database schema. Breaking DDL changes (`DROP COLUMN`, `RENAME COLUMN`, destructive `ALTER TYPE`) cause immediate production outages. Migrations must execute in four decoupled phases:
1. **Expand:** Add nullable new columns/tables alongside legacy structures; deploy dual-write logic and backwards-compatible readers.
2. **Backfill:** Populate new columns asynchronously in idempotent, throttled batches without locking hot tables.
3. **Switch:** Cut over reads/writes exclusively to the new schema once verification confirms 100% parity.
4. **Contract:** Remove legacy code references in a subsequent deployment, and only then drop deprecated columns/constraints.

### 4.4 Empirical Delivery Performance (DORA Metrics)
Pipeline health is measured quantitatively using the four **DORA Metrics** (*Accelerate*, 2018): Deployment Frequency, Lead Time for Changes, Change Failure Rate, and Mean Time to Recovery (MTTR). High velocity and high stability reinforce one another through small batch sizes and automated verification.

---

## 5. Architectural Invariants & Anti-Patterns

### Mandatory Engineering Invariants
1. **Build Once, Promote by Digest:** The exact OCI image digest (`@sha256`) validated in staging is promoted to production; rebuilding per environment is banned.
2. **Hardened Non-Root Runtimes:** Production containers execute without `root` privileges, without package managers/shells where feasible, and with bounded CPU/memory `cgroups`.
3. **Graceful Signal Handling:** Every service traps `SIGTERM`, fails readiness checks cleanly, and drains open requests/consumers prior to exit.
4. **Backward-Compatible Schema Evolution:** Every database migration preserves N-1 application compatibility throughout rollout windows.

### Prohibited Anti-Patterns
- **Mutable `:latest` Tags:** Deploying floating tags yields non-reproducible nodes and breaks deterministic rollback.
- **Secrets Baked into Image Layers:** Passing API keys via `ENV` or `ARG` in a `Dockerfile` permanently exposes credentials inside image layer metadata (`docker history`).
- **Snowflake Infrastructure & ClickOps:** Manually altering cloud firewall rules or SSH-ing into containers to patch code outside IaC/GitOps version control.
- **Big-Bang Coupled Deployments:** Releasing multi-month branches or destructive database renames coupled to application rollout without feature flags or Expand-Contract staging.

---

## 6. Academic & Seminal References

- **Burns, B., Grant, B., Oppenheimer, D., Brewer, E., & Wilkes, J. (2016).** *Borg, Omega, and Kubernetes*. ACM Queue / Communications of the ACM, 59(5), 50–57. DOI: `10.1145/2898442`.
- **Forsgren, N., Humble, J., & Kim, G. (2018).** *Accelerate: The Science of Lean Software and DevOps*. IT Revolution Press. ISBN: `978-1942788331`.
- **Humble, J., & Farley, D. (2010).** *Continuous Delivery: Reliable Software Releases through Build, Test, and Deployment Automation*. Addison-Wesley. ISBN: `978-0321601919`.
- **Morris, K. (2020).** *Infrastructure as Code: Dynamic Systems for the Cloud Age* (2nd ed.). O'Reilly Media. ISBN: `978-1098114671`.
- **Open Container Initiative (OCI).** *OCI Runtime Specification & Image Format Specification*. Linux Foundation.
- **Sato, D. (2014).** *Expand and Contract Pattern (Parallel Change) for Zero-Downtime Database Refactoring*. Thoughtworks / Martin Fowler Bliki.
- **Wiggins, A. (2011).** *The Twelve-Factor App*. Heroku Engineering Methodology.
