# 🐳 Containers, Infraestrutura Docker & Entrega Automatizada CI/CD

Este documento estabelece os padrões de engenharia de containerização, primitivas de isolamento no kernel Linux, regras de imutabilidade em Infraestrutura como Código (IaC) e pipelines automatizados de CI/CD para entregas determinísticas com zero downtime.

---

## 1. Primitivas Linux de Containers & Arquitetura OCI

Containers não são máquinas virtuais leves; são **processos Linux isolados** governados diretamente pelo kernel do host e empacotados segundo as especificações da **Open Container Initiative (OCI)**. Compreender as fronteiras do kernel evita exaustão de recursos, perda de sinais e falhas de escalação de privilégios.

```
+------------------------------------------------------------------------------+
|                       Fronteira de Isolamento OCI                            |
|                                                                              |
|  [ Processo: node / java (Non-Root UID 10001) ]                              |
|     |-- Namespaces (Visibilidade): pid, net, mnt, uts, ipc, user, cgroup     |
|     |-- cgroups v2 (Cotas):        CPU throttling, teto RAM, limite de PIDs  |
|     +-- Capabilities & Seccomp:    --cap-drop=ALL, syscalls filtradas        |
|                                                                              |
|  Sistema de Arquivos Union OverlayFS:                                        |
|     [ Camada Superior / Tmpfs ]  <-- Montagem efêmera gravável (apenas /tmp) |
|     [ Camada de Imagem 3 RO ]    <-- Artefato compilado dist/ ou .jar        |
|     [ Camada de Imagem 2 RO ]    <-- Dependências de runtime de produção     |
|     [ Camada Base 1 RO ]         <-- Userland mínimo / Distroless            |
+------------------------------------------------------------------------------+
|                         Kernel Linux Compartilhado                           |
+------------------------------------------------------------------------------+
```

- **Namespaces (Isolamento de Visibilidade):** Isolam árvore de processos (`pid`), interfaces e tabelas de roteamento (`net`), pontos de montagem (`mnt`), hostname (`uts`), IPC (`ipc`) e mapeamento UID/GID (`user`).
- **Control Groups (`cgroups v2`):** Aplicam orçamentos rígidos de hardware (cotas de CPU, tetos de memória prevenindo cascatas de OOM-killer no host e limites de PID contra fork bombs), neutralizando o problema de *noisy neighbor*.
- **OverlayFS (Camadas Copy-on-Write):** Empilha camadas imutáveis somente leitura sob uma fina camada efêmera gravável, acelerando o startup e habilitando deduplicação criptográfica em registries.

---

## 2. Engenharia de Dockerfile em Produção & Hardening

### 2.1 Multi-Stage Builds & Determinismo de Cache
Imagens de produção devem separar estritamente **ferramentas de compilação** (compiladores, devDependencies, histórico Git) do **artefato de execução**:
1. **Estágio Builder:** Instala dependências de forma determinística (`npm ci` / `mvn dependency:go-offline`), compila o código e remove pacotes de desenvolvimento.
2. **Estágio Runtime:** Copia apenas artefatos compilados para uma base mínima (`alpine` ou `distroless`), eliminando shells, `curl` e compiladores desnecessários da superfície de ataque.
3. **Ordenação de Camadas para Cache:** Copiar manifests de dependências (`package.json`, `package-lock.json`) e instalar pacotes *antes* de copiar `src/`, evitando invalidação de cache a cada edição de código.
4. **Higiene de `.dockerignore`:** Excluir `.git`, `.env*`, `node_modules`, fixtures de teste e caches locais do contexto de build.

### 2.2 Hardening & Contratos de Ciclo de Vida
- **Execução Non-Root & Privilégios Mínimos:** Trocar para usuário não privilegiado (`USER`), executar com raiz somente leitura (`--read-only` + `tmpfs` limitado em `/tmp`) e remover todas as capabilities do kernel (`--cap-drop=ALL`).
- **Fixação por Digest (`@sha256`):** Manifestos de produção referenciam imagens por digest criptográfico imutável (`@sha256:...`), nunca por tags mutáveis como `:latest`.
- **PID 1 & Graceful Shutdown (`SIGTERM`):** Processos como PID 1 ignoram manipuladores padrão de sinal se executados via shell intermediário; usar formato exec (`CMD ["dist/server.js"]`) ou init shim (`tini`). Ao receber `SIGTERM`, o serviço falha imediatamente sua `readinessProbe`, interrompe novas conexões e drena requisições em curso antes de sair com código `0`.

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

## 3. Paridade Dev/Prod, Orquestração & Infraestrutura Imutável (IaC)

### 3.1 Paridade de Ambientes (Twelve-Factor App)
Desenvolvimento, homologação e produção devem minimizar divergência de ferramentas, bancos e topologia:
- **Docker Compose Local:** Espelha motores exatos de banco, mensageria e cache com dependências por healthcheck (`condition: service_healthy`).
- **Externalização Estrita de Configuração:** O binário permanece 100% idêntico entre ambientes; parâmetros específicos entram apenas via schemas validados de ambiente ou cofres de segredos em runtime.

### 3.2 Contratos de Orquestração (Kubernetes / ECS)
Orquestradores governam o ciclo de vida dos containers por contratos determinísticos de saúde e agendamento (Burns et al., 2016):
- **`startupProbe`:** Protege runtimes de inicialização lenta (aquecimento JVM, pré-carga de cache) contra reinícios prematuros.
- **`readinessProbe`:** Controla o roteamento do Load Balancer; falha durante degradação de dependência ou drenagem por `SIGTERM` sem matar o pod.
- **`livenessProbe`:** Detecta deadlocks de event loop para acionar autorecuperação determinística.
- **`requests` vs. `limits` & PDBs:** Definir reservas explícitas de CPU/memória junto a **Pod Disruption Budgets (PDB)** e regras de anti-afinidade multi-AZ para suportar manutenções de nós sem indisponibilidade.

### 3.3 Infraestrutura como Código Declarativa (IaC)
Seguindo **Kief Morris (2020)**, provisionamento manual em console ("ClickOps") e servidores mutáveis ("snowflake servers") alterados via SSH são proibidos:
- **Provisionamento Declarativo:** Redes VPC, security groups, bancos gerenciados, políticas IAM e clusters são declarados em módulos IaC versionados (Terraform / OpenTofu), revisados via PR com diff de `plan` antes do `apply`.
- **Computação Imutável & Detecção de Drift:** Em vez de aplicar patches em nós vivos, atualizações geram novas imagens e substituem instâncias atomicamente; checagens periódicas detectam e corrigem *drift* manual na nuvem.

---

## 4. Pipelines CI/CD Automatizados & Estratégias Zero-Downtime

Seguindo **Humble & Farley (2010)** e **Forsgren, Humble & Kim (2018 — *Accelerate*)**, pipelines impõem o princípio **build-once, promote-everywhere**: o artefato compilado é assinado e promovido entre ambientes sem recompilação.

```
[Git Push/PR] -> [Quality Gates: Lint, Typecheck, Testes, Gitleaks]
                        |
                        v
                 [Multi-Stage OCI Build]
                        |
                        v
                 [SBOM + Scan CVE (Trivy) + Assinatura Cosign]
                        |
                        v
                 [Registry Imutável (@sha256 Digest)]
                        |
          +-------------+-------------+
          v                           v
    [Deploy Staging]           [Gate de Produção]
    (Smoke + E2E)              (Blue-Green / Canary + Guarda SLO)
```

### 4.1 Atestado de Cadeia de Suprimentos (Supply-Chain)
- Toda imagem gera um **SBOM** (SPDX / CycloneDX), passa por varredura automatizada de CVEs em pacotes de SO/linguagem e recebe assinatura criptográfica (Sigstore/Cosign) alinhada ao framework **SLSA** antes de entrar no registry de produção.

### 4.2 Comparativo de Estratégias de Deploy

| Estratégia | Mecanismo de Tráfego | Velocidade de Rollback | Custo de Infra | Caso de Uso Principal |
| :--- | :--- | :--- | :--- | :--- |
| **Rolling Update** | Substituição gradual de pods com `maxUnavailable=0` | Moderada (re-aplicar digest anterior) | $1\times$ base (+ surge) | APIs stateless com contratos retrocompatíveis. |
| **Blue-Green** | Duas frotas idênticas; virada atômica no LB/DNS | Instantânea (reversão de rota) | $2\times$ no pico da troca | Releases críticas exigindo corte/reversão imediata. |
| **Canary Release** | Divisão progressiva ($1\% \to 5\% \to 25\% \to 100\%$) guiada por SLO | Instantânea (zerar peso canary) | $1.05\times$ na avaliação | Detectar regressões de latência de cauda estatisticamente. |
| **Feature Flags** | Desacopla *deploy* de código da *ativação* em runtime | Sub-segundo (toggle dinâmico) | Desprezível | Rollouts graduais, dark launches e kill-switches. |

### 4.3 Migrações de Banco Zero-Downtime (Expand-and-Contract)
Durante rollouts progressivos, réplicas `v1` e `v2` operam simultaneamente sobre o mesmo schema. DDL destrutivo imediato (`DROP COLUMN`, `RENAME COLUMN`) causa queda instantânea. Migrações seguem quatro etapas desacopladas:
1. **Expand:** Adicionar novas colunas/tabelas nuláveis junto às legadas; publicar escrita dupla e leitores compatíveis com ambas.
2. **Backfill:** Preencher históricos de forma assíncrona, idempotente e controlada sem bloquear tabelas quentes.
3. **Switch:** Migrar leituras e escritas exclusivamente para a estrutura nova após validação de 100% de paridade.
4. **Contract:** Remover referências legadas em deploy posterior e só então descartar colunas obsoletas.

### 4.4 Performance Empírica de Entrega (Métricas DORA)
A saúde da esteira é mensurada pelas quatro **Métricas DORA** (*Accelerate*, 2018): Frequência de Deploy, Lead Time para Mudanças, Taxa de Falha em Mudanças e MTTR. Velocidade e estabilidade se reforçam mutuamente via lotes pequenos e verificação automatizada.

---

## 5. Invariantes Arquiteturais & Anti-Padrões

### Invariantes Obrigatórios
1. **Build Único, Promoção por Digest:** O mesmo digest OCI (`@sha256`) validado em staging é promovido para produção; recompilar por ambiente é proibido.
2. **Runtimes Non-Root Blindados:** Containers em produção rodam sem privilégios `root`, sem gerenciadores de pacote/shells quando possível e com `cgroups` limitados.
3. **Tratamento Gracioso de Sinais:** Todo serviço intercepta `SIGTERM`, falha readiness de forma limpa e drena requisições abertas antes de encerrar.
4. **Evolução Retrocompatível de Schema:** Toda migração preserva compatibilidade com a versão N-1 durante a janela de rollout.

### Anti-Padrões Proibidos
- **Tags Mutáveis `:latest`:** Implantar tags flutuantes gera nós não reproduzíveis e inviabiliza rollback determinístico.
- **Segredos em Camadas de Imagem:** Injetar chaves via `ENV` ou `ARG` no `Dockerfile` grava credenciais permanentemente nos metadados da imagem (`docker history`).
- **Infraestrutura Snowflake & ClickOps:** Alterar firewalls manualmente ou acessar containers via SSH para correções fora do controle GitOps/IaC.
- **Deploys Monolíticos Acoplados:** Lançar branches gigantes ou renomear colunas junto ao código sem feature flags ou Expand-and-Contract.

---

## 6. Referências Acadêmicas & Seminais

- **Burns, B., Grant, B., Oppenheimer, D., Brewer, E., & Wilkes, J. (2016).** *Borg, Omega, and Kubernetes*. ACM Queue / Communications of the ACM, 59(5), 50–57. DOI: `10.1145/2898442`.
- **Forsgren, N., Humble, J., & Kim, G. (2018).** *Accelerate: The Science of Lean Software and DevOps*. IT Revolution Press. ISBN: `978-1942788331`.
- **Humble, J., & Farley, D. (2010).** *Continuous Delivery: Reliable Software Releases through Build, Test, and Deployment Automation*. Addison-Wesley. ISBN: `978-0321601919`.
- **Morris, K. (2020).** *Infrastructure as Code: Dynamic Systems for the Cloud Age* (2nd ed.). O'Reilly Media. ISBN: `978-1098114671`.
- **Open Container Initiative (OCI).** *OCI Runtime Specification & Image Format Specification*. Linux Foundation.
- **Sato, D. (2014).** *Expand and Contract Pattern (Parallel Change) for Zero-Downtime Database Refactoring*. Thoughtworks / Martin Fowler Bliki.
- **Wiggins, A. (2011).** *The Twelve-Factor App*. Heroku Engineering Methodology.
