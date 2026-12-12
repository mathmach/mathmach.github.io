# 🛡️ Segurança de Rede, Blindagem de Aplicação & Prevenção de Vazamento de Dados (DLP)

Este documento codifica os controles arquiteturais de segurança, fronteiras criptográficas, invariantes de defesa em profundidade de rede e mecanismos de Prevenção de Vazamento de Dados (DLP) que regem sistemas em produção.

---

## 1. Defesa em Profundidade & Arquitetura Zero Trust

A segurança tradicional baseada apenas em perímetro assume uma zona de confiança implícita dentro da rede corporativa ou VPC na nuvem. Seguindo os **Princípios de Proteção de Saltzer & Schroeder (1975)** e o padrão **NIST SP 800-207 (Zero Trust Architecture)**, a localização na rede interna nunca concede confiança implícita: cada requisição, em cada salto, deve ser explicitamente autenticada, autorizada, criptografada e inspecionada.

```
+------------------------------------------------------------------------------+
| Camada 1: Perímetro de Borda (CDN / Anycast / WAF / Absorção DDoS)           |
|   -> Rate limiting, mitigação de bots/scraping, terminação TLS 1.3           |
+------------------------------------------------------------------------------+
                                      | (mTLS + Política de Ingress Estrita)
                                      v
+------------------------------------------------------------------------------+
| Camada 2: Segmentação de Rede & Mesh (VPC Default-Deny / Service Mesh)       |
|   -> NetworkPolicies L3/L4/L7, identidade SPIFFE, bloqueio de egress SSRF    |
+------------------------------------------------------------------------------+
                                      | (JWT OIDC de Vida Curta + Schema Guard)
                                      v
+------------------------------------------------------------------------------+
| Camada 3: Fronteira de Aplicação (OWASP ASVS / Thin Controllers)             |
|   -> Validação de schema, RBAC/ABAC, queries parametrizadas, CSP/CORS        |
+------------------------------------------------------------------------------+
                                      | (Envelope Encryption + Scrubbing DLP)
                                      v
+------------------------------------------------------------------------------+
| Camada 4: Núcleo de Dados & Telemetria (KMS Envelope + Redação de PII)       |
|   -> DEK por registro, logs de auditoria imutáveis, zero vazamento em logs   |
+------------------------------------------------------------------------------+
```

### 1.1 Princípios Fundamentais de Segurança (Saltzer & Schroeder, 1975)

1. **Privilégio Mínimo (Least Privilege):** Todo usuário, container, token de CI e papel de banco recebe estritamente as permissões mínimas necessárias ao seu contrato.
2. **Padrões Seguros contra Falhas (Fail-Safe Defaults):** Decisões de controle de acesso partem de **negação explícita**; permissões são concedidas explicitamente em vez de dependerem de listas de bloqueio.
3. **Economia de Mecanismo:** Controles de segurança residem em middlewares, proxies e adaptadores de borda centralizados e auditáveis, nunca dispersos em verificações ad-hoc.
4. **Mediação Completa:** Todo acesso a recursos protegidos passa pela camada de autorização em toda invocação, sem confiar apenas em borda ou interface visual.
5. **Separação de Privilégios:** Mutações críticas e acesso a segredos exigem múltiplas condições independentes (ex.: tokens OIDC curtos combinados com identidade criptográfica de workload).
6. **Mínimo Mecanismo Compartilhado:** Estados de tenants e workloads não compartilham buffers globais mutáveis, caches sem isolamento ou credenciais amplas multi-tenant.

---

## 2. Segurança de Rede & Transporte

### 2.1 Criptografia em Trânsito (TLS 1.3) & Autenticação Mútua (mTLS)
- **Ingress Externo (TLS 1.3, RFC 8446):** Exigir TLS 1.3 (mínimo TLS 1.2 exclusivamente com cifras AEAD), Perfect Forward Secrecy (ECDHE), HSTS (`Strict-Transport-Security`) e rotação automática de certificados curtos (ACME / cert-manager). Protocolos legados (SSLv3, TLS 1.0/1.1) e cifras fracas (RC4, 3DES, CBC sem AEAD) são estritamente desativados.
- **Service Mesh Leste-Oeste (mTLS & SPIFFE):** O tráfego interno entre microsserviços percorre canais criptografados com **TLS mútuo (mTLS)**. Cada workload comprova identidade criptográfica via X.509 SVIDs de curta duração (SPIFFE) rotacionados automaticamente em memória, eliminando chaves de API estáticas compartilhadas entre serviços internos.

### 2.2 Microssegmentação & Controles de Egress Anti-SSRF
- **Políticas de Rede Default-Deny:** Namespaces computacionais aplicam allowlists explícitas de entrada e saída; apenas pares declarados se comunicam em portas específicas. Bancos de dados e brokers permanecem em sub-redes privadas sem alocação de IP público.
- **Proxy de Proteção SSRF:** Qualquer requisição HTTP de saída disparada por URL fornecida por usuário atravessa um proxy de egress que resolve DNS antes de conectar, fixa o IP resolvido e bloqueia incondicionalmente loopback (`127.0.0.0/8`, `::1/128`), faixas privadas RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) e metadados cloud (`169.254.169.254/32`).

### 2.3 Resiliência de Borda & Higiene de Tráfego
- Ataques volumétricos L3/L4 e exaustão de camada L7 são absorvidos na borda CDN/WAF antes de alcançar a frota de computação.
- Proxies reversos impõem limites rígidos de cabeçalhos, tamanho de payload, timeouts ociosos e encerramento de clientes lentos (proteção contra `Slowloris`).

---

## 3. Segurança de Aplicação (OWASP ASVS) & Anti-Scraping

Seguindo **OWASP ASVS Nível 2+** e o **OWASP Top 10**, a validação de segurança opera diretamente nas Portas Hexagonais de entrada antes que a execução alcance o Núcleo de Domínio Puro.

### 3.1 Autenticação & Autorização Granular
- **AuthN (OAuth 2.0 / OIDC + PKCE):** Clientes interativos autenticam via fluxo Authorization Code com PKCE; tokens são JWTs assinados de curta duração validados contra endpoints JWKS rotativos (`aud`, `iss`, `exp`, `nbf` e allowlist explícita de `alg` bloqueando `alg=none` ou confusão de chave HMAC).
- **AuthZ (RBAC / ABAC & Anti-BOLA):** Toda consulta e comando de domínio vincula o registro ao principal e tenant autenticado (`WHERE id = :id AND tenant_id = :authTenantId`), neutralizando Broken Object Level Authorization (BOLA/IDOR).

### 3.2 Defesas contra Injeção, Navegador & Cross-Origin
- **Persistência Parametrizada:** Consultas SQL/NoSQL vinculam parâmetros exclusivamente via prepared statements ou query builders tipados; interpolação de strings em queries, comandos shell ou templates é proibida.
- **Schemas Estritos na Fronteira:** DTOs de entrada passam por validação fail-closed que rejeita campos desconhecidos, chaves de prototype pollution (`__proto__`, `constructor`) e dimensões fora de limite.
- **Hardening de Browser:** Endpoints web aplicam `Content-Security-Policy` (CSP), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, allowlists estritas de CORS (nunca `*` com credenciais) e cookies `HttpOnly; Secure; SameSite=Lax/Strict` contra XSS e CSRF.

### 3.3 Proteção em Camadas contra Web Scraping & Abuso
APIs críticas de inteligência de mercado e dados financeiros combinam múltiplos sinais contra extração automatizada:
1. **Rate Limiting por Token Bucket:** Cotas distribuídas em janela deslizante indexadas por tenant autenticado, chave de API e ASN.
2. **Fingerprinting Comportamental & TLS:** Detecção de automação headless, ausência de telemetria legítima e enumeração sequencial de alta velocidade.
3. **Limites de Paginação & Projeção:** Tetos rígidos por página, cursores opacos em lugar de offsets sequenciais e marcas d'água criptográficas quando aplicável.

---

## 4. Proteção de Dados, Criptografia & Prevenção de Vazamento (DLP)

### 4.1 Política de Classificação de Dados

| Nível | Classificação | Exemplos | Controles Obrigatórios em Trânsito e Repouso |
| :--- | :--- | :--- | :--- |
| **Nível 1** | **Público** | Páginas públicas, docs de arquitetura | TLS 1.3 em trânsito; checksums de integridade (SRI / SHA-256). |
| **Nível 2** | **Interno** | Métricas operacionais, telemetria comum | Controle AuthN/mTLS; sub-redes privadas em VPC. |
| **Nível 3** | **Confidencial** | Contratos financeiros, precificação, trilhas | TLS 1.3 + mTLS; criptografia KMS em repouso; trilha RBAC. |
| **Nível 4** | **Restrito / PII** | CPF/documentos, credenciais, tokens bancários | **Envelope Encryption** por registro; logs mascarados; TTL e DLP. |

### 4.2 Arquitetura de Envelope Encryption (NIST SP 800-57)
Pelo Princípio Ponta-a-Ponta de Saltzer, criptografia apenas no disco deixa colunas sensíveis expostas a administradores de banco, dumps SQL ou vazamento de backups. Campos de Nível 4 utilizam **Envelope Encryption**:
1. Uma **Data Encryption Key (DEK)** exclusiva é gerada via CSPRNG por registro ou tenant e cifra o conteúdo com criptografia autenticada (`AES-256-GCM` ou `ChaCha20-Poly1305`) vinculando `AAD` (`tenant_id` e `record_id` para impedir troca de ciphertext).
2. A DEK é cifrada (wrapped) por uma **Key Encryption Key (KEK)** não exportável em HSM/KMS (`AWS KMS`, `GCP KMS`, `HashiCorp Vault`).
3. Apenas o ciphertext, nonce/IV, tag de autenticação e DEK cifrada são gravados; chaves em texto claro nunca tocam disco ou logs.

```
Texto Claro PII + AAD (tenant_id, record_id)
       |
       +---[ AES-256-GCM(DEK) ]---> Ciphertext + Auth Tag
                                           +
DEK em Claro ---[ KMS Encrypt(KEK) ]---> DEK Cifrada  ===> Registro Persistido
  (zerada da RAM após operação)
```

### 4.3 Redação em Telemetria, Higiene de Segredos & LGPD/GDPR
- **Scrubbing de Logs & Traces:** Exportadores de log estruturado e OpenTelemetry aplicam serialização allowlist-first e redação automática de campos sensíveis (`password`, `token`, `authorization`, `cpf`, `ssn`, `cookie`) antes de deixar a memória do processo, evitando vazamento acidental de PII ou tokens Bearer em agregadores de log.
- **Prevenção de Segredos em Repositório:** Barreiras `.env` no pre-commit, varredura `gitleaks` no stage e inspeção completa do histórico Git no CI bloqueiam credenciais no armazenamento imutável. Segredos expostos passam por revogação e rotação imediatas.
- **Privacy by Design (LGPD / GDPR):** Minimização na coleta, TTL determinístico de retenção, pseudonimização analítica e **apagamento criptográfico** (destruir a DEK de um titular torna backups históricos imutáveis ilegíveis).

---

## 5. Modelagem de Ameaças (Mapeamento STRIDE)

Antes de publicar novas fronteiras de rede ou fluxos de persistência, componentes são avaliados via **STRIDE** (Shostack, 2014):

| Ameaça STRIDE | Propriedade Violada | Mitigação Arquitetural |
| :--- | :--- | :--- |
| **Spoofing** | Autenticação | OIDC + PKCE, JWT curto validado via JWKS, identidades mTLS SPIFFE. |
| **Tampering** | Integridade | TLS 1.3 AEAD, `AES-256-GCM` com `AAD`, digests SHA-256 CAS, imagens assinadas. |
| **Repudiation** | Não-repúdio | Logs de auditoria append-only assinados com `trace_id`, principal ID e timestamp imutável. |
| **Information Disclosure** | Confidencialidade (Anti-Leak) | Envelope encryption, scrubbing de PII em logs, escopo estrito por tenant, bloqueio SSRF, Gitleaks. |
| **Denial of Service** | Disponibilidade | Absorção WAF/DDoS na borda, rate limiting distribuído, Circuit Breakers, filas limitadas. |
| **Elevation of Privilege** | Autorização | Mediação completa em Domínio/Casos de Uso, containers non-root read-only, IAM mínimo. |

---

## 6. Invariantes Arquiteturais & Anti-Padrões

### Invariantes Obrigatórios
1. **Zero Confiança Implícita na Rede:** Toda aresta interna e externa exige criptografia (`TLS 1.3` / `mTLS`) e verificação criptográfica explícita de identidade.
2. **Zero Segredos ou PII em Claro em Artefatos e Logs:** Credenciais nunca residem no controle de versão ou camadas de imagem; pipelines de telemetria mascaram campos restritos antes da emissão.
3. **Autorização Fail-Closed:** Credenciais ausentes, malformadas ou expiradas encerram o fluxo com `401`/`403` explícito — nunca recorrem a perfis anônimos ou padrão.
4. **Mediação por Tenant e Propriedade:** Toda leitura ou escrita de estado pertencente a um tenant vincula estruturalmente o identificador autenticado.

### Anti-Padrões Proibidos
- **Segurança Apenas de Perímetro ("Castelo e Fosso"):** Operar HTTP em texto claro ou Redis/banco sem autenticação na VPC sob a falácia de que "a rede interna é segura".
- **Segredos em Camadas de Imagem ou Sem Rotação:** Embutir chaves via `ENV`/`ARG` no Dockerfile ou manter tokens estáticos perenes entre ambientes.
- **Dump de Payloads Brutos em Debug:** Registrar `req.headers`, `req.body` ou stack traces completos contendo JWTs, cookies ou dados pessoais em stdout.
- **Autorização Apenas no Client-Side:** Ocultar botões de UI ou confiar em `userId`/`role` enviados pelo cliente sem validação criptográfica no servidor.

---

## 7. Referências Acadêmicas & Seminais

- **NIST SP 800-207 (Rose, S., Borchert, O., Mitchell, S., & Connelly, S., 2020).** *Zero Trust Architecture*. National Institute of Standards and Technology. DOI: `10.6028/NIST.SP.800-207`.
- **NIST SP 800-57 Part 1 Rev. 5 (Barker, E., 2020).** *Recommendation for Key Management: General*. National Institute of Standards and Technology. DOI: `10.6028/NIST.SP.800-57pt1r5`.
- **OWASP Foundation (2021).** *Application Security Verification Standard (ASVS 4.0.3) & OWASP Top 10*. Open Worldwide Application Security Project.
- **Rescorla, E. (2018).** *The Transport Layer Security (TLS) Protocol Version 1.3*. IETF RFC 8446. DOI: `10.17487/RFC8446`.
- **Saltzer, J. H., & Schroeder, M. D. (1975).** *The Protection of Information in Computer Systems*. Proceedings of the IEEE, 63(9), 1278–1308. DOI: `10.1109/PROC.1975.9939`.
- **Shostack, A. (2014).** *Threat Modeling: Designing for Security*. Wiley. ISBN: `978-1118809990`.
