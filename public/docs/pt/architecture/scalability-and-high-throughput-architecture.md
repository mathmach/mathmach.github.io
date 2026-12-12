# 📈 Arquitetura de Escalabilidade & Sistemas de Alta Vazão

Este documento conecta limites teóricos de filas e escalabilidade a topologias de produção: computação stateless, balanceamento de carga, hashing consistente, cache distribuído, particionamento de dados, backpressure e autoscaling orientado a métricas.

---

## 1. Dimensões de Escala, Statelessness & Limites Matemáticos

Escalabilidade é a capacidade mensurável de um sistema absorver taxas crescentes de chegada ($\lambda$) e volumes de dados preservando SLAs de latência de cauda ($\mathcal{P}_{95}, \mathcal{P}_{99}$) e custo unitário controlado.

### 1.1 Conectando Lei de Little e Lei Universal da Escalabilidade (USL) à Infraestrutura
Conforme formalizado na base de performance, o escalonamento horizontal obedece à **Lei de Little** e à **Universal Scalability Law (USL, Gunther, 2008)**:

$$L = \lambda W \qquad \qquad C(N) = \frac{N}{1 + \sigma(N - 1) + \kappa N(N - 1)}$$

- **Contenção ($\sigma$):** Gargalos serializados — bloqueios compartilhados em linha de banco, pools de conexão esgotados, filas de escrita única — achatam o ganho de vazão independentemente da adição de nós ($N$).
- **Coerência ($\kappa$):** Coordenação síncrona entre nós — tempestades de invalidação de cache distribuído, quóruns síncronos multi-região ou replicação de sessão sticky — provoca **escalabilidade retrógrada**, na qual adicionar o nó $N+1$ reduz a vazão agregada.
- Escalar sistemas consiste, portanto, em **eliminar contenção mutável compartilhada** e **minimizar coerência síncrona entre nós**.

### 1.2 Escala Vertical, Horizontal & o Cubo de Escala AKF
Segundo **Abbott & Fisher (2015, *The Art of Scalability*)**, sistemas escalam em três eixos ortogonais:
- **Eixo X (Clonagem Horizontal):** Replicar instâncias stateless idênticas atrás de um balanceador de carga. Exige **zero afinidade de sessão em memória**; estado efêmero migra para cache distribuído ou bancos externos.
- **Eixo Y (Decomposição Funcional):** Separar domínios em serviços isolados por contexto delimitado e pools independentes de leitura/escrita.
- **Eixo Z (Particionamento de Dados / Sharding):** Dividir grandes volumes em shards independentes por tenant, região ou hash de entidade quando um único nó atinge saturação de IOPS ou armazenamento.

---

## 2. Ingresso de Tráfego, Balanceamento & Hashing Consistente

```
[ Clientes ]
     |
     v
[ DNS Anycast + Edge CDN ]  ---> Assets estáticos e respostas públicas em borda
     |
     v
[ Load Balancer L4 / L7 ]   ---> Terminação TLS, health probes, least-connections
     |
     +-------------------+-------------------+
     v                   v                   v
[ Pod Stateless 1 ] [ Pod Stateless 2 ] [ Pod Stateless N ]  <-- HPA / KEDA Autoscale
     |                   |                   |
     +-------------------+-------------------+
                         |
           +-------------+-------------+
           v                           v
[ Cluster de Cache Distribuído ]  [ Barramento / Fila Limitada ]
  (Anel de Hashing Consistente)     (Workers Assíncronos + Backpressure)
           |                           |
           v                           v
[ Pool de Conexões (PgBouncer) -> Banco Primário + Réplicas de Leitura / Shards ]
```

### 2.1 Balanceamento L4 vs. L7 & Políticas de Seleção
- **Layer 4 (Transporte):** Opera diretamente sobre pacotes TCP/UDP via NAT ou DSR (Direct Server Return) com overhead mínimo para milhões de pacotes por segundo.
- **Layer 7 (Aplicação):** Inspeciona cabeçalhos HTTP/gRPC, rotas e claims JWT para viabilizar divisão Canary, WAF e roteamento por contexto.
- **Algoritmos de Roteamento:** Round-Robin simples degrada sob custos heterogêneos de requisição. Frotas em produção adotam **Least Connections** ou **Power of Two Choices (P2C)** (Mitzenmacher, 2001): amostrar dois backends aleatórios e escolher o menos carregado reduz o tamanho máximo de fila exponencialmente de $\Theta(\frac{\log n}{\log \log n})$ para $\Theta(\log \log n)$ sem coordenação global.

### 2.2 Hashing Consistente para Partições com Estado (Karger et al., 1997)
Roteamento ingênuo por módulo (`hash(key) % N`) remapeia quase $100\%$ das chaves quando um nó entra ou cai, gerando colapsos de cache miss ou rebalanceamento massivo. O **Hashing Consistente** distribui nós e chaves em um anel hash ($[0, 2^{32}-1]$ ou $2^{64}-1$) com **Nós Virtuais (vnodes)** para equilibrar capacidades distintas:
- Adicionar ou remover 1 nó entre $N$ realoca apenas $\mathcal{O}(K / N)$ do total de chaves $K$, preservando a taxa de acerto durante escalonamento elástico e rolling restarts.

---

## 3. Cache Distribuído Multicamadas & Coerência

Caches trocam memória limitada ($M$) e obsolescência controlada por redução de latência em ordens de grandeza, organizados em hierarquia: Browser/HTTP (`Cache-Control`, `ETag`, `Stale-While-Revalidate`) $\to$ Edge CDN $\to$ Cache Distribuído (Redis/Valkey) $\to$ Buffer Pool do Banco.

### 3.1 Topologias de Sincronização de Cache

| Padrão | Fluxo de Leitura / Escrita | Perfil de Consistência | Carga Ideal |
| :--- | :--- | :--- | :--- |
| **Cache-Aside (Lazy)** | App consulta cache; em miss lê banco e popula cache. | Eventual (TTL + invalidação explícita na escrita). | APIs intensivas em leitura tolerantes a breve defasagem. |
| **Read-Through** | Provedor de cache carrega chaves ausentes de forma transparente. | Eventual (centraliza lógica de carregamento). | Camadas padronizadas de busca por objeto. |
| **Write-Through** | App grava sincronamente em cache e banco em conjunto. | Alta atualização na leitura; maior latência de escrita. | Cargas que exigem paridade imediata pós-escrita. |
| **Write-Behind (Back)** | App grava no cache; worker assíncrono agrupa flushes ao banco. | Máxima vazão de escrita; risco de perda sem log durável. | Telemetria de alta frequência, contadores e agregados. |

### 3.2 Mitigação de Modos de Falha em Produção
1. **Cache Stampede (Thundering Herd):** Quando uma chave quente expira sob milhares de requisições por segundo, todas falham juntas e bombardeiam o banco simultaneamente.
   - *Mitigações:* **Singleflight / Coalescência de Requisições** (apenas um chamador recalcula enquanto os demais aguardam a mesma promessa), **Recomposição Probabilística Antecipada** (XFetch) e **TTL com Jitter Aleatório** ($\text{TTL} + \mathcal{U}(0, \Delta)$) evitando expirações sincronizadas.
2. **Cache Penetration (Chaves Inexistentes):** Consultas repetidas para IDs inexistentes ignoram o cache e atingem o banco continuamente.
   - *Mitigações:* **Filtros de Bloom** antes do acesso a armazenamento e **Negative Caching** (armazenar sentinelas `null` com TTL curto).
3. **Saturação de Hot Key:** Uma única chave viral satura a placa de rede de um shard Redis mesmo com folga no cluster.
   - *Mitigações:* **Micro-caches L1 em memória** de vida curtíssima ($1\text{--}5\text{s}$) ou replicação de chave por sufixo entre shards (`key#0..key#k`).

---

## 4. Escalabilidade da Camada de Dados

Enquanto nós de computação escalam trivialmente, o estado persiste sujeito à física (CAP/PACELC), tornando a camada de dados o gargalo decisivo em sistemas de alta vazão.

### 4.1 Connection Pooling & Disciplina de Consultas
- Cada conexão ativa consome memória RAM e processos do sistema operacional no banco. Funções serverless ou centenas de containers abrindo TCP/TLS diretos esgotam `max_connections` rapidamente.
- Empregar **Pooling em Modo Transação** (`PgBouncer` / proxies de pool) entre a frota e o banco primário para multiplexar milhares de clientes efêmeros em conexões limitadas de worker ($2 \times \text{núcleos CPU} + \text{fator de disco}$).
- Eliminar amplificação $N+1$ com joins em lote, data loaders e índices compostos cobertos ($\mathcal{O}(\log n)$).

### 4.2 Réplicas de Leitura & Consistência Read-Your-Own-Writes
- Descarregar consultas analíticas, listagens e rotas de leitura intensiva para **Réplicas de Leitura** assíncronas.
- **Garantia Read-Your-Own-Writes:** Para evitar leituras defasadas logo após uma mutação do próprio usuário, rotear suas leituras imediatamente posteriores para o primário (ou validar um marcador mínimo de LSN) durante a janela de atraso da replicação.

### 4.3 Sharding Horizontal & Estratégias de Particionamento (Kleppmann, 2017)
Quando escala vertical e réplicas saturam em IOPS de escrita ou armazenamento, particionar dados entre shards independentes:
- **Particionamento por Hash:** Aplica hash determinístico em chave de alta cardinalidade (`tenant_id`, `account_id`) garantindo distribuição uniforme de escrita.
- **Particionamento por Intervalo / Série Temporal:** Partição por janelas monotônicas (tabelas mensais de razão), habilitando *partition pruning* e arquivamento $\mathcal{O}(1)$ sem custo de `VACUUM`.
- **Invariante de Co-localização:** Escolher chaves de shard que mantenham fronteiras transacionais dentro de um único shard; joins distribuídos e travas 2PC entre shards reintroduzem colapso de coerência $\kappa$.

---

## 5. Desacoplamento Assíncrono, Backpressure & Autoscaling Elástico

### 5.1 Nivelamento de Carga por Filas & Backpressure
Picos de tráfego frequentemente excedem a capacidade síncrona de escrita em banco por $10\times$ a $100\times$.
- **Load Leveling:** Desacoplar aceitação na borda de processamento pesado persistindo comandos em streams particionados (Kafka, SQS, RabbitMQ) com garantias de **Transactional Outbox** e concorrência controlada nos consumidores.
- **Backpressure & Descarte Adaptativo (Load Shedding):** Filas ilimitadas convertem picos passageiros em quedas por OOM e latência infinita ($W = L / \lambda$). Impor **limites rígidos de fila**, rejeitar excesso cedo na borda com `HTTP 429 Too Many Requests` + `Retry-After` (com backoff exponencial e full jitter nos clientes) e descartar cargas de baixa prioridade primeiro para preservar transações essenciais.

### 5.2 Autoscaling Elástico Orientado a Sinais
- **Além de Médias de CPU:** Uso médio de CPU reage tarde demais a saturação de sockets, espera de I/O ou acúmulo súbito em filas.
- **HPA / Escalonamento Orientado a Eventos (KEDA):** Acionar autoscaling usando **indicadores preditivos da Lei de Little** — atraso de consumo em fila (consumer lag), concorrência ativa e saturação RED/$\mathcal{P}_{95}$ — combinado a imagens pré-aquecidas e readiness probes para absorver rampas de tráfego suavemente.
- **Dimensionamento (VPA) & Multi-AZ:** Combinar escalonamento horizontal com recomendações VPA e distribuição uniforme entre Zonas de Disponibilidade.

---

## 6. Invariantes Arquiteturais & Anti-Padrões

### Invariantes Obrigatórios
1. **Camada de Computação Stateless:** Réplicas não retêm estado de sessão local; qualquer pod pode ser encerrado ou substituído a qualquer instante sem perda de sessão ativa.
2. **Filas Limitadas & Jitter Exponencial:** Toda fila interna, pool de workers e retry HTTP impõe capacidade máxima, timeout e backoff com jitter.
3. **Cache Protegido contra Stampede:** Caches críticos combinam invalidação com jitter de TTL e coalescência singleflight para blindar o armazenamento em reinícios ou expirações.
4. **Persistência com Pool & Consciência de Partição:** Frotas concorrentes conectam via poolers centralizados e indexam predicados alinhados à chave de partição.

### Anti-Padrões Proibidos
- **Sessões Sticky em Memória:** Fixar usuários a instâncias específicas via cookie impede rolling deploys, drenagem canary e scale-in elástico.
- **Tempestades de Retry Ilimitadas:** Retries síncronos sem backoff, jitter ou Circuit Breakers multiplicam o tráfego sobre backends degradados em $3\times$ a $10\times$ (falha metaestável).
- **Caches sem Limite de Memória ou Evicção:** Mapas em memória sem teto (`OOMKilled`) ou TTLs fixos sincronizados gerando apagões periódicos no banco.
- **Escalar Apenas por CPU Média:** Deixar pools e filas de entrada saturarem enquanto a CPU permanece ociosa aguardando I/O externo.

---

## 7. Referências Acadêmicas & Seminais

- **Abbott, M. L., & Fisher, M. T. (2015).** *The Art of Scalability: Scalable Web Architecture, Processes, and Organizations for the Modern Enterprise* (2nd ed.). Addison-Wesley. ISBN: `978-0134032801`.
- **Gunther, N. J. (2008).** *A General Theory of Computational Scalability Based on Rational Functions*. arXiv:0808.1431. DOI: `10.48550/arXiv.0808.1431`.
- **Karger, D., Lehman, E., Leighton, T., Panigrahy, R., Levine, M., & Lewin, D. (1997).** *Consistent Hashing and Random Trees: Distributed Caching Protocols for Relieving Hot Spots on the World Wide Web*. ACM STOC '97, 654–663. DOI: `10.1145/258533.258660`.
- **Kleppmann, M. (2017).** *Designing Data-Intensive Applications: The Big Ideas Behind Reliable, Scalable, and Maintainable Systems*. O'Reilly Media. ISBN: `978-1449373320`.
- **Little, J. D. C. (1961).** *A Proof for the Queuing Formula: $L = \lambda W$*. Operations Research, 9(3), 383–387. DOI: `10.1287/opre.9.3.383`.
- **Mitzenmacher, M. (2001).** *The Power of Two Choices in Randomized Load Balancing*. IEEE Transactions on Parallel and Distributed Systems, 12(10), 1094–1104. DOI: `10.1109/71.963420`.
