# 🛡️ Seguridad de Red, Blindaje de Aplicación & Prevención de Fuga de Datos (DLP)

Este documento codifica los controles arquitectónicos de seguridad, fronteras criptográficas, invariantes de defensa en profundidad de red y mecanismos de Prevención de Fuga de Datos (DLP) que rigen los sistemas en producción.

---

## 1. Defensa en Profundidad & Arquitectura Zero Trust

La seguridad tradicional basada únicamente en perímetro asume una zona de confianza implícita dentro de la red corporativa o VPC en la nube. Siguiendo los **Principios de Protección de Saltzer & Schroeder (1975)** y el estándar **NIST SP 800-207 (Zero Trust Architecture)**, la ubicación dentro de la red interna nunca otorga confianza implícita: cada petición, en cada salto, debe ser explícitamente autenticada, autorizada, cifrada e inspeccionada.

```
+------------------------------------------------------------------------------+
| Capa 1: Perímetro de Borde (CDN / Anycast / WAF / Absorción DDoS)            |
|   -> Rate limiting, mitigación de bots/scraping, terminación TLS 1.3         |
+------------------------------------------------------------------------------+
                                      | (mTLS + Política de Ingress Estricta)
                                      v
+------------------------------------------------------------------------------+
| Capa 2: Segmentación de Red & Mesh (VPC Default-Deny / Service Mesh)         |
|   -> NetworkPolicies L3/L4/L7, identidad SPIFFE, bloqueo de egress SSRF      |
+------------------------------------------------------------------------------+
                                      | (JWT OIDC de Vida Corta + Schema Guard)
                                      v
+------------------------------------------------------------------------------+
| Capa 3: Frontera de Aplicación (OWASP ASVS / Thin Controllers)               |
|   -> Validación de esquema, RBAC/ABAC, consultas parametrizadas, CSP/CORS    |
+------------------------------------------------------------------------------+
                                      | (Envelope Encryption + Scrubbing DLP)
                                      v
+------------------------------------------------------------------------------+
| Capa 4: Núcleo de Datos & Telemetría (KMS Envelope + Redacción de PII)       |
|   -> DEK por registro, logs de auditoría inmutables, cero fugas en logs      |
+------------------------------------------------------------------------------+
```

### 1.1 Principios Fundamentales de Seguridad (Saltzer & Schroeder, 1975)

1. **Mínimo Privilegio (Least Privilege):** Todo usuario, contenedor, token de CI y rol de base de datos recibe estrictamente los permisos mínimos requeridos por su contrato.
2. **Valores por Defecto Seguros contra Fallos (Fail-Safe Defaults):** Las decisiones de control de acceso parten de **denegación explícita**; los permisos se otorgan explícitamente en lugar de depender de listas de bloqueo.
3. **Economía de Mecanismo:** Los controles de seguridad residen en middlewares, proxies y adaptadores de frontera centralizados y auditables, nunca dispersos en validaciones ad-hoc.
4. **Mediación Completa:** Todo acceso a recursos protegidos atraviesa la capa de autorización en cada invocación, sin confiar únicamente en el borde o la interfaz visual.
5. **Separación de Privilegios:** Las mutaciones críticas y el acceso a secretos exigen múltiples condiciones independientes (p. ej., tokens OIDC cortos combinados con identidad criptográfica de carga de trabajo).
6. **Mínimo Mecanismo Compartido:** El estado de distintos tenants y cargas de trabajo no comparte buffers globales mutables, cachés sin aislamiento ni credenciales amplias multi-tenant.

---

## 2. Seguridad de Red & Transporte

### 2.1 Cifrado en Tránsito (TLS 1.3) & Autenticación Mutua (mTLS)
- **Ingress Externo (TLS 1.3, RFC 8446):** Exigir TLS 1.3 (mínimo TLS 1.2 exclusivamente con cifrados AEAD), Perfect Forward Secrecy (ECDHE), HSTS (`Strict-Transport-Security`) y rotación automática de certificados cortos (ACME / cert-manager). Protocolos heredados (SSLv3, TLS 1.0/1.1) y cifrados débiles (RC4, 3DES, CBC sin AEAD) quedan estrictamente deshabilitados.
- **Service Mesh Este-Oeste (mTLS & SPIFFE):** El tráfico interno entre microservicios recorre canales cifrados con **TLS mutuo (mTLS)**. Cada carga de trabajo demuestra identidad criptográfica mediante X.509 SVIDs de corta duración (SPIFFE) rotados automáticamente en memoria, eliminando claves de API estáticas compartidas entre servicios internos.

### 2.2 Microsegmentación & Controles de Egress Anti-SSRF
- **Políticas de Red Default-Deny:** Los namespaces de cómputo aplican listas de permitidos explícitas de entrada y salida; solo pares declarados se comunican por puertos específicos. Bases de datos y brokers permanecen en subredes privadas sin asignación de IP pública.
- **Proxy de Protección SSRF:** Cualquier petición HTTP saliente originada por una URL proporcionada por el usuario pasa por un proxy de egress que resuelve DNS antes de conectar, fija la IP resuelta y bloquea incondicionalmente loopback (`127.0.0.0/8`, `::1/128`), rangos privados RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) y metadatos cloud (`169.254.169.254/32`).

### 2.3 Resiliencia de Borde & Higiene de Tráfico
- Ataques volumétricos L3/L4 y agotamiento en capa L7 se absorben en el borde CDN/WAF antes de alcanzar la flota de cómputo.
- Los proxies inversos imponen límites estrictos de cabeceras, tamaño de cuerpo, timeouts inactivos y cierre de clientes lentos (protección contra `Slowloris`).

---

## 3. Seguridad de Aplicación (OWASP ASVS) & Anti-Scraping

Siguiendo **OWASP ASVS Nivel 2+** y el **OWASP Top 10**, la validación de seguridad opera directamente en los Puertos Hexagonales de entrada antes de que la ejecución alcance el Núcleo de Dominio Puro.

### 3.1 Autenticación & Autorización Granular
- **AuthN (OAuth 2.0 / OIDC + PKCE):** Clientes interactivos autentican mediante flujo Authorization Code con PKCE; los tokens son JWTs firmados de corta duración validados contra endpoints JWKS rotativos (`aud`, `iss`, `exp`, `nbf` y lista explícita de `alg` bloqueando `alg=none` o confusión de clave HMAC).
- **AuthZ (RBAC / ABAC & Anti-BOLA):** Toda consulta y comando de dominio vincula el registro al principal y tenant autenticado (`WHERE id = :id AND tenant_id = :authTenantId`), neutralizando Broken Object Level Authorization (BOLA/IDOR).

### 3.2 Defensas contra Inyección, Navegador & Cross-Origin
- **Persistencia Parametrizada:** Las consultas SQL/NoSQL enlazan parámetros exclusivamente mediante sentencias preparadas o constructores tipados; la interpolación de cadenas en consultas, comandos shell o plantillas queda prohibida.
- **Esquemas Estrictos en Frontera:** Los DTOs de entrada pasan validación fail-closed que rechaza campos desconocidos, claves de prototype pollution (`__proto__`, `constructor`) y dimensiones fuera de rango.
- **Blindaje de Navegador:** Los endpoints web aplican `Content-Security-Policy` (CSP), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, listas estrictas de CORS (nunca `*` con credenciales) y cookies `HttpOnly; Secure; SameSite=Lax/Strict` contra XSS y CSRF.

### 3.3 Protección en Capas contra Web Scraping & Abuso
Las APIs críticas de inteligencia financiera y datos de mercado combinan múltiples señales contra extracción automatizada:
1. **Rate Limiting por Token Bucket:** Cuotas distribuidas en ventana deslizante indexadas por tenant autenticado, clave API y ASN.
2. **Fingerprinting Comportamental & TLS:** Detección de automatización headless, ausencia de telemetría legítima y enumeración secuencial de alta velocidad.
3. **Límites de Paginación & Proyección:** Topes estrictos por página, cursores opacos en lugar de offsets secuenciales y marcas de agua criptográficas cuando corresponda.

---

## 4. Protección de Datos, Cifrado & Prevención de Fugas (DLP)

### 4.1 Política de Clasificación de Datos

| Nivel | Clasificación | Ejemplos | Controles Obligatorios en Tránsito y Reposo |
| :--- | :--- | :--- | :--- |
| **Nivel 1** | **Público** | Páginas públicas, docs de arquitectura | TLS 1.3 en tránsito; sumas de integridad (SRI / SHA-256). |
| **Nivel 2** | **Interno** | Métricas operacionales, telemetría común | Control AuthN/mTLS; subredes privadas en VPC. |
| **Nivel 3** | **Confidencial** | Contratos financieros, precios, auditorías | TLS 1.3 + mTLS; cifrado KMS en reposo; trazabilidad RBAC. |
| **Nivel 4** | **Restringido / PII** | Documentos nacionales, credenciales, tokens | **Envelope Encryption** por registro; logs enmascarados; TTL y DLP. |

### 4.2 Arquitectura de Envelope Encryption (NIST SP 800-57)
Según el Principio Fin-a-Fin de Saltzer, el cifrado únicamente en disco deja columnas sensibles expuestas a administradores de base, volcados SQL o fugas de copias de seguridad. Los campos de Nivel 4 utilizan **Envelope Encryption**:
1. Una **Data Encryption Key (DEK)** única se genera vía CSPRNG por registro o tenant y cifra el contenido con cifrado autenticado (`AES-256-GCM` o `ChaCha20-Poly1305`) vinculando `AAD` (`tenant_id` y `record_id` para impedir intercambio de texto cifrado).
2. La DEK se cifra (envuelve) mediante una **Key Encryption Key (KEK)** no exportable dentro de un HSM/KMS (`AWS KMS`, `GCP KMS`, `HashiCorp Vault`).
3. Solo el texto cifrado, nonce/IV, etiqueta de autenticación y DEK cifrada se almacenan; las claves en texto plano nunca tocan disco ni logs.

```
Texto Plano PII + AAD (tenant_id, record_id)
       |
       +---[ AES-256-GCM(DEK) ]---> Ciphertext + Auth Tag
                                           +
DEK en Claro ---[ KMS Encrypt(KEK) ]---> DEK Cifrada  ===> Registro Persistido
  (borrada de RAM tras la operación)
```

### 4.3 Redacción en Telemetría, Higiene de Secretos & LGPD/GDPR
- **Scrubbing de Logs & Trazas:** Los exportadores de log estructurado y OpenTelemetry aplican serialización allowlist-first y redacción automática de campos sensibles (`password`, `token`, `authorization`, `cpf`, `ssn`, `cookie`) antes de salir de memoria del proceso, evitando fugas accidentales de PII o tokens Bearer hacia agregadores.
- **Prevención de Secretos en Repositorio:** Barreras `.env` en pre-commit, escaneo `gitleaks` en stage e inspección completa del historial Git en CI bloquean credenciales en el almacenamiento inmutable. Los secretos expuestos se revocan y rotan de inmediato.
- **Privacidad por Diseño (LGPD / GDPR):** Minimización en la recolección, TTL determinístico de retención, seudonimización analítica y **borrado criptográfico** (destruir la DEK de un titular vuelve ilegibles las copias históricas inmutables).

---

## 5. Modelado de Amenazas (Mapeo STRIDE)

Antes de publicar nuevas fronteras de red o flujos de persistencia, los componentes se evalúan mediante **STRIDE** (Shostack, 2014):

| Amenaza STRIDE | Propiedad Violada | Mitigación Arquitectónica |
| :--- | :--- | :--- |
| **Spoofing** | Autenticación | OIDC + PKCE, JWT corto validado vía JWKS, identidades mTLS SPIFFE. |
| **Tampering** | Integridad | TLS 1.3 AEAD, `AES-256-GCM` con `AAD`, digests SHA-256 CAS, imágenes firmadas. |
| **Repudiation** | No repudio | Logs de auditoría append-only firmados con `trace_id`, principal ID y timestamp inmutable. |
| **Information Disclosure** | Confidencialidad (Anti-Fuga) | Envelope encryption, scrubbing de PII en logs, alcance estricto por tenant, bloqueo SSRF, Gitleaks. |
| **Denial of Service** | Disponibilidad | Absorción WAF/DDoS en borde, rate limiting distribuido, Circuit Breakers, colas acotadas. |
| **Elevation of Privilege** | Autorización | Mediación completa en Dominio/Casos de Uso, contenedores non-root read-only, IAM mínimo. |

---

## 6. Invariantes Arquitectónicos & Anti-Patrones

### Invariantes Obligatorios
1. **Cero Confianza Implícita en la Red:** Toda arista interna y externa exige cifrado (`TLS 1.3` / `mTLS`) y verificación criptográfica explícita de identidad.
2. **Cero Secretos o PII en Claro en Artefactos y Logs:** Las credenciales nunca residen en el control de versiones ni en capas de imagen; los pipelines de telemetría enmascaran campos restringidos antes de emitirlos.
3. **Autorización Fail-Closed:** Credenciales ausentes, malformadas o expiradas finalizan el flujo con `401`/`403` explícito — nunca recurren a perfiles anónimos ni predeterminados.
4. **Mediación por Tenant y Propiedad:** Toda lectura o escritura de estado perteneciente a un tenant vincula estructuralmente el identificador autenticado.

### Anti-Patrones Prohibidos
- **Seguridad Solo de Perímetro ("Castillo y Foso"):** Operar HTTP en texto plano o Redis/bases de datos sin autenticación en la VPC bajo la falacia de que "la red interna es segura".
- **Secretos en Capas de Imagen o Sin Rotación:** Incrustar claves vía `ENV`/`ARG` en el Dockerfile o mantener tokens estáticos perennes entre entornos.
- **Volcado de Payloads Crudos en Debug:** Registrar `req.headers`, `req.body` o trazas de error completas con JWTs, cookies o datos personales en stdout.
- **Autorización Solo en Client-Side:** Ocultar botones de UI o confiar en `userId`/`role` enviados por el cliente sin validación criptográfica en el servidor.

---

## 7. Referencias Académicas & Seminales

- **NIST SP 800-207 (Rose, S., Borchert, O., Mitchell, S., & Connelly, S., 2020).** *Zero Trust Architecture*. National Institute of Standards and Technology. DOI: `10.6028/NIST.SP.800-207`.
- **NIST SP 800-57 Part 1 Rev. 5 (Barker, E., 2020).** *Recommendation for Key Management: General*. National Institute of Standards and Technology. DOI: `10.6028/NIST.SP.800-57pt1r5`.
- **OWASP Foundation (2021).** *Application Security Verification Standard (ASVS 4.0.3) & OWASP Top 10*. Open Worldwide Application Security Project.
- **Rescorla, E. (2018).** *The Transport Layer Security (TLS) Protocol Version 1.3*. IETF RFC 8446. DOI: `10.17487/RFC8446`.
- **Saltzer, J. H., & Schroeder, M. D. (1975).** *The Protection of Information in Computer Systems*. Proceedings of the IEEE, 63(9), 1278–1308. DOI: `10.1109/PROC.1975.9939`.
- **Shostack, A. (2014).** *Threat Modeling: Designing for Security*. Wiley. ISBN: `978-1118809990`.
