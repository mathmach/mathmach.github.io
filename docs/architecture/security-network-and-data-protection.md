# 🛡️ Network Security, Application Hardening & Data Leak Prevention

This document codifies the architectural security controls, cryptographic boundaries, network defense-in-depth invariants, and Data Leak Prevention (DLP) mechanisms governing production systems.

---

## 1. Defense-in-Depth & Zero Trust Architecture

Traditional perimeter-only security assumes an implicit trust boundary inside the internal corporate or cloud network. Following **Saltzer & Schroeder's Protection Principles (1975)** and **NIST SP 800-207 (Zero Trust Architecture)**, internal network location never grants implicit trust: every request across every hop must be explicitly authenticated, authorized, encrypted, and inspected.

```
+------------------------------------------------------------------------------+
| Layer 1: Edge Perimeter (CDN / Anycast / WAF / DDoS Absorption)              |
|   -> Rate limiting, bot/scraping mitigation, TLS 1.3 termination             |
+------------------------------------------------------------------------------+
                                      | (mTLS + Strict Ingress Policy)
                                      v
+------------------------------------------------------------------------------+
| Layer 2: Network & Mesh Segmentation (Default-Deny VPC / Service Mesh)       |
|   -> L3/L4/L7 NetworkPolicies, SPIFFE workload identity, SSRF egress blocks  |
+------------------------------------------------------------------------------+
                                      | (Short-Lived OIDC JWT + Schema Guard)
                                      v
+------------------------------------------------------------------------------+
| Layer 3: Application Boundary (OWASP ASVS / Thin Controllers)                |
|   -> Input schema validation, RBAC/ABAC checks, parameterized queries, CSP   |
+------------------------------------------------------------------------------+
                                      | (Envelope Encryption + DLP Scrubbing)
                                      v
+------------------------------------------------------------------------------+
| Layer 4: Data & Telemetry Core (KMS Envelope Encryption + PII Redaction)     |
|   -> Per-record DEK, immutable audit logs, zero plaintext PII/secret leaks   |
+------------------------------------------------------------------------------+
```

### 1.1 Foundational Security Principles (Saltzer & Schroeder, 1975)

1. **Least Privilege:** Every user, container, CI token, and database role receives strictly the minimum permissions required to fulfill its contract.
2. **Fail-Safe Defaults:** Access control decisions default to **explicit deny**; permissions must be granted explicitly rather than excluded via blocklists.
3. **Economy of Mechanism:** Security enforcement mechanisms reside in centralized, auditable middleware, proxies, and boundary adapters rather than scattered ad-hoc checks.
4. **Complete Mediation:** Every access to every protected resource must pass through authorization enforcement on every invocation, never relying exclusively on edge or UI checks.
5. **Separation of Privilege:** Critical mutations and secret access require multi-factor conditions or dual-party verification (e.g., short-lived OIDC tokens paired with cryptographic workload identity).
6. **Least Common Mechanism:** Tenant and workload state must not share mutable global buffers, unisolated caches, or permissive cross-tenant credentials.

---

## 2. Network & Transport Security

### 2.1 Transport Encryption (TLS 1.3) & Mutual Authentication (mTLS)
- **External Ingress (TLS 1.3, RFC 8446):** Enforce TLS 1.3 (minimum TLS 1.2 with AEAD ciphers only), Perfect Forward Secrecy (ECDHE), HSTS (`Strict-Transport-Security`), and automated short-lived certificate rotation (ACME / cert-manager). Legacy protocols (SSLv3, TLS 1.0/1.1) and weak ciphers (RC4, 3DES, CBC without AEAD) are strictly disabled.
- **East-West Service Mesh (mTLS & SPIFFE):** Inter-service traffic across microservices traverses encrypted channels with **mutual TLS (mTLS)**. Each workload proves cryptographic identity via short-lived X.509 SVIDs (SPIFFE) rotated automatically in memory, eliminating static shared API keys between internal services.

### 2.2 Micro-Segmentation & SSRF Egress Controls
- **Default-Deny Network Policies:** Compute namespaces enforce explicit ingress/egress allowlists; only declared service-to-service edges may communicate on explicit ports. Databases and internal message brokers remain isolated in private subnets with zero public IP allocation.
- **SSRF Protection Proxy:** Any outbound HTTP fetch triggered by user-supplied URLs must route through a hardened egress proxy that resolves DNS prior to connection, pins the resolved IP, and unconditionally blocks loopback (`127.0.0.0/8`, `::1/128`), RFC 1918 private ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and cloud metadata endpoints (`169.254.169.254/32`).

### 2.3 Edge Resilience & Traffic Hygiene
- Volumetric L3/L4 floods and L7 application exhaustion are absorbed at the CDN/WAF edge before reaching compute fleets.
- Reverse proxies enforce strict header size caps, request body limits, idle timeouts, and slow-client termination (`Slowloris` protection).

---

## 3. Application Security (OWASP ASVS) & Anti-Scraping

Following **OWASP ASVS Level 2+** and the **OWASP Top 10**, security enforcement sits directly at inbound Hexagonal Ports before execution reaches the Pure Domain Kernel.

### 3.1 Authentication & Fine-Grained Authorization
- **AuthN (OAuth 2.0 / OIDC + PKCE):** Interactive clients authenticate via OAuth 2.0 Authorization Code flow with PKCE; tokens are issued as short-lived signed JWTs validated against rotating JWKS endpoints (`aud`, `iss`, `exp`, `nbf`, and explicit `alg` allowlist preventing `alg=none` or HMAC key-confusion attacks).
- **AuthZ (RBAC / ABAC & Anti-BOLA):** Every domain query and command scopes records to the authenticated principal and tenant (`WHERE id = :id AND tenant_id = :authTenantId`), neutralizing Broken Object Level Authorization (BOLA/IDOR).

### 3.2 Injection, Browser & Cross-Origin Defenses
- **Parameterized Persistence:** SQL/NoSQL queries bind parameters exclusively via prepared statements or typed query builders; string interpolation into queries, shell commands, or template engines is banned.
- **Strict Boundary Schemas:** Inbound DTOs are validated against fail-closed runtime schemas rejecting unknown keys, prototype pollution keys (`__proto__`, `constructor`), and out-of-range dimensions.
- **Browser Hardening:** Public web endpoints enforce explicit `Content-Security-Policy` (CSP), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, strict CORS origin allowlists (never `*` with credentials), and `HttpOnly; Secure; SameSite=Lax/Strict` session cookies against XSS and CSRF.

### 3.3 Layered Anti-Scraping & Abuse Mitigation
High-value financial and market-intelligence APIs apply multi-signal defense against automated extraction:
1. **Token-Bucket Rate Limiting:** Distributed sliding-window quotas keyed by authenticated tenant, API key, and autonomous subnet ASN.
2. **Behavioral & TLS Fingerprinting:** Detection of headless automation anomalies, missing browser telemetry signatures, and high-velocity sequential enumeration.
3. **Pagination Caps & Field Projection:** Hard maximum page sizes, opaque cursor tokens instead of sequential integer offsets, and cryptographic payload watermarking where appropriate.

---

## 4. Data Protection, Cryptography & Data Leak Prevention (DLP)

### 4.1 Data Classification Policy

| Tier | Classification | Examples | Mandatory Storage & Transit Controls |
| :--- | :--- | :--- | :--- |
| **Tier 1** | **Public** | Marketing pages, public architecture docs | TLS 1.3 in transit; integrity checksums (SRI / SHA-256). |
| **Tier 2** | **Internal** | Operational metrics, non-sensitive telemetry | AuthN/mTLS access control; VPC private subnets. |
| **Tier 3** | **Confidential** | Financial contracts, proprietary pricing, audit trails | TLS 1.3 + mTLS; KMS-backed encryption at rest; RBAC audit log. |
| **Tier 4** | **Restricted / PII** | National IDs, credentials, card/bank tokens, health data | **Envelope Encryption** per record; masked logs; strict TTL & DLP scan. |

### 4.2 Envelope Encryption Architecture (NIST SP 800-57)
Per Saltzer's End-to-End Principle, storage-volume encryption alone leaves sensitive rows exposed to database administrators, SQL dumps, or backup leaks. Tier 4 fields use **Envelope Encryption**:
1. A unique **Data Encryption Key (DEK)** is generated via CSPRNG per record or tenant and encrypts the payload using authenticated encryption (`AES-256-GCM` or `ChaCha20-Poly1305`) with Additional Authenticated Data (`AAD` binding `tenant_id` and `record_id` to stop ciphertext swapping).
2. The DEK is encrypted (wrapped) by a non-exportable **Key Encryption Key (KEK)** inside a Hardware Security Module / KMS (`AWS KMS`, `GCP KMS`, `HashiCorp Vault`).
3. Only the ciphertext, nonce/IV, authentication tag, and wrapped DEK are persisted; plaintext keys never touch disk or application logs.

```
Plaintext PII + AAD (tenant_id, record_id)
       |
       +---[ AES-256-GCM(DEK) ]---> Ciphertext + Auth Tag
                                           +
Plaintext DEK ---[ KMS Encrypt(KEK) ]---> Wrapped DEK  ===> Persisted Row
  (zeroized in RAM after operation)
```

### 4.3 Telemetry Scrubbing, Secret Hygiene & LGPD/GDPR Engineering
- **Structured Log & Trace Scrubbing:** Logging and OpenTelemetry exporters enforce automated allowlist-first serialization and regex/field-key redaction (`password`, `token`, `authorization`, `cpf`, `ssn`, `cookie`) before records leave process memory, guaranteeing zero accidental PII or bearer-token exfiltration into log aggregators.
- **Repository Secret Prevention:** Pre-commit `.env` guards, `gitleaks` staged scanning, and full Git history inspection in CI prevent hardcoded credentials from entering immutable object storage. Compromised secrets undergo immediate revocation and rotation.
- **Privacy by Design (LGPD / GDPR):** Data minimization at collection boundaries, deterministic retention TTLs, pseudonymization of analytical exports, and **cryptographic erasure** (destroying a tenant/subject DEK renders historical immutable backups unreadable).

---

## 5. Threat Modeling (STRIDE Mapping)

Before shipping new network boundaries or storage integrations, components are evaluated using **STRIDE** (Shostack, 2014):

| STRIDE Threat | Security Property Violated | Architectural Mitigation |
| :--- | :--- | :--- |
| **Spoofing** | Authentication | OIDC + PKCE, short-lived JWT with JWKS validation, mTLS SPIFFE workload identities. |
| **Tampering** | Integrity | TLS 1.3 AEAD, `AES-256-GCM` with `AAD`, SHA-256 CAS digests, signed container images. |
| **Repudiation** | Non-repudiation | Append-only cryptographic audit logs signed with `trace_id`, principal ID, and immutable timestamps. |
| **Information Disclosure** | Confidentiality (Anti-Leak) | Envelope encryption, PII log scrubbing, strict RBAC/tenant scoping, SSRF blocks, Gitleaks gates. |
| **Denial of Service** | Availability | Edge WAF/DDoS absorption, distributed rate limiting, Circuit Breakers, bounded queues & load shedding. |
| **Elevation of Privilege** | Authorization | Complete mediation in Domain/Use Case layer, non-root read-only containers, least-privilege IAM. |

---

## 6. Architectural Invariants & Anti-Patterns

### Mandatory Engineering Invariants
1. **Zero Implicit Network Trust:** Every internal and external transport edge requires encryption (`TLS 1.3` / `mTLS`) and explicit cryptographic identity verification.
2. **Zero Plaintext Secrets or PII in Artifacts & Logs:** Secrets never reside in source control or container layers; telemetry pipelines redact restricted fields prior to emission.
3. **Fail-Closed Authorization Boundaries:** Missing, malformed, or expired credentials unconditionally terminate execution with explicit `401`/`403` errors—never silently falling back to anonymous or default admin roles.
4. **Tenant & Object Ownership Mediation:** Every database read or write of tenant-owned state structurally binds the authenticated principal identifier.

### Prohibited Anti-Patterns
- **Perimeter-Only ("Moat-and-Castle") Security:** Running unencrypted plaintext HTTP or unauthenticated Redis/DB ports inside a VPC under the fallacy that "the internal network is safe."
- **Secrets in Env Vars/Images Without Rotation:** Baking credentials into Docker build layers or leaving long-lived static keys unrotated across environments.
- **Logging Raw Payloads for Debugging:** Dumping complete `req.headers`, `req.body`, or uncensored exception stacks containing JWTs, cookies, or customer PII to stdout.
- **Client-Side-Only Authorization:** Hiding UI buttons or trusting client-supplied `userId`/`role` claims without server-side cryptographic validation.

---

## 7. Academic & Seminal References

- **NIST SP 800-207 (Rose, S., Borchert, O., Mitchell, S., & Connelly, S., 2020).** *Zero Trust Architecture*. National Institute of Standards and Technology. DOI: `10.6028/NIST.SP.800-207`.
- **NIST SP 800-57 Part 1 Rev. 5 (Barker, E., 2020).** *Recommendation for Key Management: General*. National Institute of Standards and Technology. DOI: `10.6028/NIST.SP.800-57pt1r5`.
- **OWASP Foundation (2021).** *Application Security Verification Standard (ASVS 4.0.3) & OWASP Top 10*. Open Worldwide Application Security Project.
- **Rescorla, E. (2018).** *The Transport Layer Security (TLS) Protocol Version 1.3*. IETF RFC 8446. DOI: `10.17487/RFC8446`.
- **Saltzer, J. H., & Schroeder, M. D. (1975).** *The Protection of Information in Computer Systems*. Proceedings of the IEEE, 63(9), 1278–1308. DOI: `10.1109/PROC.1975.9939`.
- **Shostack, A. (2014).** *Threat Modeling: Designing for Security*. Wiley. ISBN: `978-1118809990`.
