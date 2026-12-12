# 🐳 Contenedores, Infraestructura Docker & Entrega Automatizada CI/CD

Este documento establece los estándares de ingeniería de contenerización, primitivas de aislamiento en el kernel Linux, reglas de inmutabilidad en Infraestructura como Código (IaC) y pipelines automatizados de CI/CD para entregas determinísticas con cero tiempo de inactividad.

---

## 1. Primitivas Linux de Contenedores & Arquitectura OCI

Los contenedores no son máquinas virtuales ligeras; son **procesos Linux aislados** gobernados directamente por el kernel del host y empaquetados según las especificaciones de la **Open Container Initiative (OCI)**. Comprender las fronteras del kernel evita agotamiento de recursos, pérdida de señales y fallos de escalada de privilegios.

```
+------------------------------------------------------------------------------+
|                       Frontera de Aislamiento OCI                            |
|                                                                              |
|  [ Proceso: node / java (Non-Root UID 10001) ]                               |
|     |-- Namespaces (Visibilidad): pid, net, mnt, uts, ipc, user, cgroup      |
|     |-- cgroups v2 (Cuotas):      CPU throttling, techo RAM, límite de PIDs  |
|     +-- Capabilities & Seccomp:   --cap-drop=ALL, syscalls filtradas         |
|                                                                              |
|  Sistema de Archivos Union OverlayFS:                                        |
|     [ Capa Superior / Tmpfs ]   <-- Montaje efímero grabable (solo /tmp)     |
|     [ Capa de Imagen 3 RO ]     <-- Artefacto compilado dist/ o .jar         |
|     [ Capa de Imagen 2 RO ]     <-- Dependencias de runtime de producción    |
|     [ Capa Base 1 RO ]          <-- Userland mínimo / Distroless             |
+------------------------------------------------------------------------------+
|                         Kernel Linux Compartido                              |
+------------------------------------------------------------------------------+
```

- **Namespaces (Aislamiento de Visibilidad):** Aíslan árbol de procesos (`pid`), interfaces y tablas de enrutamiento (`net`), puntos de montaje (`mnt`), hostname (`uts`), IPC (`ipc`) y mapeo UID/GID (`user`).
- **Control Groups (`cgroups v2`):** Aplican presupuestos estrictos de hardware (cuotas de CPU, techos de memoria que evitan cascadas del OOM-killer en el host y límites de PID contra fork bombs), neutralizando el problema de *noisy neighbor*.
- **OverlayFS (Capas Copy-on-Write):** Apila capas inmutables de solo lectura debajo de una fina capa efímera grabable, acelerando el arranque y habilitando deduplicación criptográfica en registros.

---

## 2. Ingeniería de Dockerfile en Producción & Hardening

### 2.1 Multi-Stage Builds & Determinismo de Caché
Las imágenes de producción deben separar estrictamente las **herramientas de compilación** (compiladores, devDependencies, historial Git) del **artefacto de ejecución**:
1. **Etapa Builder:** Instala dependencias de forma determinística (`npm ci` / `mvn dependency:go-offline`), compila el código y elimina paquetes de desarrollo.
2. **Etapa Runtime:** Copia solo artefactos compilados hacia una base mínima (`alpine` o `distroless`), eliminando shells, `curl` y compiladores innecesarios de la superficie de ataque.
3. **Orden de Capas para Caché:** Copiar manifiestos de dependencias (`package.json`, `package-lock.json`) e instalar paquetes *antes* de copiar `src/`, evitando invalidar la caché en cada edición de código.
4. **Higiene de `.dockerignore`:** Excluir `.git`, `.env*`, `node_modules`, fixtures de prueba y cachés locales del contexto de construcción.

### 2.2 Hardening & Contratos de Ciclo de Vida
- **Ejecución Non-Root & Privilegios Mínimos:** Cambiar a un usuario sin privilegios (`USER`), ejecutar con raíz de solo lectura (`--read-only` + `tmpfs` acotado en `/tmp`) y eliminar todas las capacidades del kernel (`--cap-drop=ALL`).
- **Fijación por Digest (`@sha256`):** Los manifiestos de producción referencian imágenes por digest criptográfico inmutable (`@sha256:...`), nunca por etiquetas mutables como `:latest`.
- **PID 1 & Apagado Elegante (`SIGTERM`):** Los procesos ejecutados como PID 1 ignoran manejadores predeterminados de señal si corren mediante shell intermedio; usar formato exec (`CMD ["dist/server.js"]`) o init shim (`tini`). Al recibir `SIGTERM`, el servicio falla inmediatamente su `readinessProbe`, deja de aceptar nuevas conexiones y drena las peticiones en curso antes de salir con código `0`.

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

## 3. Paridad Dev/Prod, Orquestación & Infraestructura Inmutable (IaC)

### 3.1 Paridad de Entornos (Twelve-Factor App)
Desarrollo, homologación y producción deben minimizar divergencias de herramientas, bases de datos y topología:
- **Docker Compose Local:** Replica motores exactos de base de datos, mensajería y caché con dependencias por healthcheck (`condition: service_healthy`).
- **Externalización Estricta de Configuración:** El binario permanece 100% idéntico entre entornos; los parámetros específicos se inyectan únicamente mediante esquemas validados de entorno o almacenes de secretos en runtime.

### 3.2 Contratos de Orquestación (Kubernetes / ECS)
Los orquestadores gobiernan el ciclo de vida de los contenedores mediante contratos determinísticos de salud y planificación (Burns et al., 2016):
- **`startupProbe`:** Protege runtimes de arranque lento (calentamiento JVM, precarga de caché) frente a reinicios prematuros.
- **`readinessProbe`:** Controla el enrutamiento del Balanceador de Carga; falla durante degradación de dependencias o drenaje por `SIGTERM` sin matar el pod.
- **`livenessProbe`:** Detecta bloqueos del event loop para activar autorrecuperación determinística.
- **`requests` vs. `limits` & PDBs:** Definir reservas explícitas de CPU/memoria junto a **Pod Disruption Budgets (PDB)** y reglas de antiafinidad multi-AZ para soportar mantenimientos de nodos sin indisponibilidad.

### 3.3 Infraestructura como Código Declarativa (IaC)
Siguiendo a **Kief Morris (2020)**, el aprovisionamiento manual en consola ("ClickOps") y los servidores mutables ("snowflake servers") parcheados por SSH quedan prohibidos:
- **Aprovisionamiento Declarativo:** Redes VPC, security groups, bases gestionadas, políticas IAM y clústeres se declaran en módulos IaC versionados (Terraform / OpenTofu), revisados por PR con diff de `plan` antes de `apply`.
- **Cómputo Inmutable & Detección de Drift:** En lugar de parchear nodos en ejecución, las actualizaciones generan nuevas imágenes y reemplazan instancias atómicamente; comprobaciones periódicas detectan y corrigen *drift* manual en la nube.

---

## 4. Pipelines CI/CD Automatizados & Estrategias Zero-Downtime

Siguiendo a **Humble & Farley (2010)** y **Forsgren, Humble & Kim (2018 — *Accelerate*)**, los pipelines imponen el principio **build-once, promote-everywhere**: el artefacto compilado se firma y se promueve entre entornos sin recompilarse.

```
[Git Push/PR] -> [Quality Gates: Lint, Typecheck, Pruebas, Gitleaks]
                        |
                        v
                 [Multi-Stage OCI Build]
                        |
                        v
                 [SBOM + Escaneo CVE (Trivy) + Firma Cosign]
                        |
                        v
                 [Registro Inmutable (@sha256 Digest)]
                        |
          +-------------+-------------+
          v                           v
    [Deploy Staging]           [Gate de Producción]
    (Smoke + E2E)              (Blue-Green / Canary + Guarda SLO)
```

### 4.1 Atestación de Cadena de Suministro (Supply-Chain)
- Toda imagen genera un **SBOM** (SPDX / CycloneDX), atraviesa escaneo automatizado de CVEs en paquetes de SO/lenguaje y recibe firma criptográfica (Sigstore/Cosign) alineada con **SLSA** antes de promocionarse al registro de producción.

### 4.2 Comparativa de Estrategias de Despliegue

| Estrategia | Mecanismo de Tráfico | Velocidad de Rollback | Coste de Infra | Caso de Uso Principal |
| :--- | :--- | :--- | :--- | :--- |
| **Rolling Update** | Reemplazo gradual de pods respetando `maxUnavailable=0` | Moderada (reaplicar digest previo) | $1\times$ base (+ surge) | APIs stateless con contratos retrocompatibles. |
| **Blue-Green** | Dos flotas idénticas; cambio atómico en LB/DNS | Instantánea (revertir ruta) | $2\times$ durante cambio | Releases críticos que exigen corte/reversión inmediata. |
| **Canary Release** | División progresiva ($1\% \to 5\% \to 25\% \to 100\%$) guiada por SLO | Instantánea (poner peso canary a $0\%$) | $1.05\times$ en evaluación | Detectar regresiones de latencia de cola estadísticamente. |
| **Feature Flags** | Desacopla *despliegue* de código de *activación* en runtime | Sub-segundo (cambio dinámico) | Despreciable | Rollouts graduales, dark launches e interruptores. |

### 4.3 Migraciones de Base Zero-Downtime (Expand-and-Contract)
Durante despliegues progresivos, réplicas `v1` y `v2` operan simultáneamente sobre el mismo esquema. Cambios DDL destructivos inmediatos (`DROP COLUMN`, `RENAME COLUMN`) causan caídas instantáneas. Las migraciones siguen cuatro fases desacopladas:
1. **Expand:** Agregar columnas/tablas nuevas anulables junto a las heredadas; desplegar escritura dual y lectores compatibles con ambas.
2. **Backfill:** Poblar datos históricos de forma asíncrona, idempotente y dosificada sin bloquear tablas calientes.
3. **Switch:** Dirigir lecturas y escrituras exclusivamente al nuevo esquema tras verificar 100% de paridad.
4. **Contract:** Retirar referencias heredadas en un despliegue posterior y solo entonces eliminar columnas obsoletas.

### 4.4 Rendimiento Empírico de Entrega (Métricas DORA)
La salud del pipeline se mide cuantitativamente mediante las cuatro **Métricas DORA** (*Accelerate*, 2018): Frecuencia de Despliegue, Lead Time para Cambios, Tasa de Fallo en Cambios y MTTR. Velocidad y estabilidad se refuerzan mutuamente mediante lotes pequeños y verificación automatizada.

---

## 5. Invariantes Arquitectónicos & Anti-Patrones

### Invariantes Obligatorios
1. **Compilación Única, Promoción por Digest:** El mismo digest OCI (`@sha256`) validado en staging se promueve a producción; recompilar por entorno está prohibido.
2. **Runtimes Non-Root Blindados:** Los contenedores en producción operan sin privilegios `root`, sin gestores de paquetes/shells cuando sea viable y con `cgroups` acotados.
3. **Manejo Elegante de Señales:** Todo servicio captura `SIGTERM`, falla readiness limpiamente y drena peticiones abiertas antes de salir.
4. **Evolución Retrocompatible de Esquema:** Toda migración preserva compatibilidad con la versión N-1 durante la ventana de despliegue.

### Anti-Patrones Prohibidos
- **Etiquetas Mutables `:latest`:** Desplegar etiquetas flotantes produce nodos no reproducibles e impide rollbacks determinísticos.
- **Secretos en Capas de Imagen:** Pasar claves mediante `ENV` o `ARG` en un `Dockerfile` expone credenciales permanentemente en los metadatos de la imagen (`docker history`).
- **Infraestructura Snowflake & ClickOps:** Alterar firewalls manualmente o entrar por SSH a contenedores para parchear código fuera de GitOps/IaC.
- **Despliegues Monolíticos Acoplados:** Lanzar ramas gigantes o renombrar columnas junto al código sin feature flags ni Expand-and-Contract.

---

## 6. Referencias Académicas & Seminales

- **Burns, B., Grant, B., Oppenheimer, D., Brewer, E., & Wilkes, J. (2016).** *Borg, Omega, and Kubernetes*. ACM Queue / Communications of the ACM, 59(5), 50–57. DOI: `10.1145/2898442`.
- **Forsgren, N., Humble, J., & Kim, G. (2018).** *Accelerate: The Science of Lean Software and DevOps*. IT Revolution Press. ISBN: `978-1942788331`.
- **Humble, J., & Farley, D. (2010).** *Continuous Delivery: Reliable Software Releases through Build, Test, and Deployment Automation*. Addison-Wesley. ISBN: `978-0321601919`.
- **Morris, K. (2020).** *Infrastructure as Code: Dynamic Systems for the Cloud Age* (2nd ed.). O'Reilly Media. ISBN: `978-1098114671`.
- **Open Container Initiative (OCI).** *OCI Runtime Specification & Image Format Specification*. Linux Foundation.
- **Sato, D. (2014).** *Expand and Contract Pattern (Parallel Change) for Zero-Downtime Database Refactoring*. Thoughtworks / Martin Fowler Bliki.
- **Wiggins, A. (2011).** *The Twelve-Factor App*. Heroku Engineering Methodology.
