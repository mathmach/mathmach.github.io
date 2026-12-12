# 📈 Arquitectura de Escalabilidad & Sistemas de Alto Rendimiento

Este documento conecta los límites teóricos de colas y escalabilidad con topologías de producción: cómputo stateless, balanceo de carga, hashing consistente, caché distribuida, particionamiento de datos, backpressure y autoescalado guiado por métricas.

---

## 1. Dimensiones de Escala, Statelessness & Límites Matemáticos

La escalabilidad es la capacidad medible de un sistema para absorber tasas crecientes de llegada ($\lambda$) y volúmenes de datos preservando SLAs de latencia de cola ($\mathcal{P}_{95}, \mathcal{P}_{99}$) con coste unitario acotado.

### 1.1 Conectando la Ley de Little y la Ley Universal de Escalabilidad (USL) a la Infraestructura
Según nuestra base de rendimiento, el escalado horizontal obedece a la **Ley de Little** y a la **Universal Scalability Law (USL, Gunther, 2008)**:

$$L = \lambda W \qquad \qquad C(N) = \frac{N}{1 + \sigma(N - 1) + \kappa N(N - 1)}$$

- **Contención ($\sigma$):** Cuellos de botella serializados — bloqueos compartidos de fila en base de datos, pools de conexión saturados, colas de escritor único — aplanan el rendimiento sin importar cuántos nodos ($N$) se añadan.
- **Coherencia ($\kappa$):** Coordinación síncrona entre nodos — tormentas de invalidación de caché distribuida, quórums síncronos multirregión o replicación de sesión sticky — provoca **escalado retrógrado**, donde añadir el nodo $N+1$ reduce el rendimiento agregado.
- Escalar sistemas consiste, por tanto, en **eliminar la contención mutable compartida** y **minimizar la coherencia síncrona entre nodos**.

### 1.2 Escalado Vertical, Horizontal & el Cubo de Escala AKF
Siguiendo a **Abbott & Fisher (2015, *The Art of Scalability*)**, los sistemas escalan en tres ejes ortogonales:
- **Eje X (Clonación Horizontal):** Replicar instancias stateless idénticas detrás de un balanceador de carga. Exige **cero afinidad de sesión en memoria**; el estado efímero pasa a cachés distribuidas o almacenes externos.
- **Eje Y (Descomposición Funcional):** Separar dominios en servicios aislados por contexto delimitado y pools independientes de lectura/escritura.
- **Eje Z (Particionamiento de Datos / Sharding):** Dividir grandes volúmenes en shards independientes por tenant, región o hash de entidad cuando un único nodo alcanza saturación de IOPS o almacenamiento.

---

## 2. Ingreso de Tráfico, Balanceo & Hashing Consistente

```
[ Clientes ]
     |
     v
[ DNS Anycast + Edge CDN ]  ---> Assets estáticos y respuestas públicas en borde
     |
     v
[ Balanceador L4 / L7 ]     ---> Terminación TLS, health probes, least-connections
     |
     +-------------------+-------------------+
     v                   v                   v
[ Pod Stateless 1 ] [ Pod Stateless 2 ] [ Pod Stateless N ]  <-- HPA / KEDA Autoscale
     |                   |                   |
     +-------------------+-------------------+
                         |
           +-------------+-------------+
           v                           v
[ Clúster de Caché Distribuida ]  [ Bus de Eventos / Cola Acotada ]
  (Anillo de Hashing Consistente)   (Workers Asíncronos + Backpressure)
           |                           |
           v                           v
[ Pool de Conexiones (PgBouncer) -> Primario + Réplicas de Lectura / Shards ]
```

### 2.1 Balanceo L4 vs. L7 & Políticas de Selección
- **Capa 4 (Transporte):** Opera directamente sobre paquetes TCP/UDP mediante NAT o DSR (Direct Server Return) con sobrecarga mínima para millones de paquetes por segundo.
- **Capa 7 (Aplicación):** Inspecciona cabeceras HTTP/gRPC, rutas y claims JWT para habilitar división Canary, WAF y enrutamiento por contexto.
- **Algoritmos de Enrutamiento:** Round-Robin simple se degrada ante costes heterogéneos por petición. Las flotas en producción utilizan **Least Connections** o **Power of Two Choices (P2C)** (Mitzenmacher, 2001): muestrear dos backends aleatorios y elegir el menos cargado reduce la longitud máxima de cola exponencialmente de $\Theta(\frac{\log n}{\log \log n})$ a $\Theta(\log \log n)$ sin coordinación global.

### 2.2 Hashing Consistente para Particiones con Estado (Karger et al., 1997)
El enrutamiento ingenuo por módulo (`hash(key) % N`) reasigna casi el $100\%$ de las claves cuando un nodo entra o cae, provocando tormentas catastróficas de cache miss o reequilibrio. El **Hashing Consistente** distribuye nodos y claves sobre un anillo hash ($[0, 2^{32}-1]$ o $2^{64}-1$) con **Nodos Virtuales (vnodes)** para equilibrar capacidades heterogéneas:
- Añadir o retirar 1 nodo entre $N$ reubica únicamente $\mathcal{O}(K / N)$ del total de claves $K$, preservando la tasa de aciertos durante escalado elástico y reinicios progresivos.

---

## 3. Caché Distribuida Multicapa & Coherencia

Las cachés intercambian memoria acotada ($M$) y obsolescencia controlada por reducciones de latencia en órdenes de magnitud, organizadas jerárquicamente: Navegador/HTTP (`Cache-Control`, `ETag`, `Stale-While-Revalidate`) $\to$ Edge CDN $\to$ Caché Distribuida (Redis/Valkey) $\to$ Buffer Pool de Base de Datos.

### 3.1 Topologías de Sincronización de Caché

| Patrón | Flujo de Lectura / Escritura | Perfil de Consistencia | Carga Óptima |
| :--- | :--- | :--- | :--- |
| **Cache-Aside (Lazy)** | App consulta caché; en miss lee BD y puebla caché. | Eventual (TTL + invalidación explícita al escribir). | APIs intensivas en lectura tolerantes a breve desfase. |
| **Read-Through** | El proveedor de caché carga claves ausentes transparentemente. | Eventual (centraliza lógica de carga). | Capas estandarizadas de búsqueda por objeto. |
| **Write-Through** | App escribe síncronamente en caché y BD conjuntamente. | Alta frescura de lectura; mayor latencia de escritura. | Cargas que exigen paridad inmediata tras escritura. |
| **Write-Behind (Back)** | App escribe en caché; worker asíncrono agrupa flushes a BD. | Máximo throughput de escritura; riesgo sin log durable. | Telemetría de alta frecuencia, contadores y agregados. |

### 3.2 Mitigación de Modos de Fallo en Producción
1. **Cache Stampede (Thundering Herd):** Cuando una clave caliente expira bajo miles de peticiones por segundo, todas fallan a la vez y saturan la base de datos simultáneamente.
   - *Mitigaciones:* **Singleflight / Coalescencia de Peticiones** (un solo llamador recalcula mientras los demás esperan la misma promesa), **Recomposición Probabilística Anticipada** (XFetch) y **TTL con Jitter Aleatorio** ($\text{TTL} + \mathcal{U}(0, \Delta)$) evitando expiraciones sincronizadas.
2. **Cache Penetration (Claves Inexistentes):** Consultas repetidas para IDs inexistentes omiten la caché y golpean la base continuamente.
   - *Mitigaciones:* **Filtros de Bloom** antes del almacenamiento y **Negative Caching** (cachear centinelas `null` con TTL corto).
3. **Saturación de Hot Key:** Una sola clave viral satura la tarjeta de red de un shard Redis pese a haber capacidad libre en el clúster.
   - *Mitigaciones:* **Micro-cachés L1 en memoria** de vida muy corta ($1\text{--}5\text{s}$) o replicación de clave por sufijo entre shards (`key#0..key#k`).

---

## 4. Escalabilidad de la Capa de Datos

Mientras los nodos de cómputo escalan trivialmente, el estado permanece sujeto a la física (CAP/PACELC), haciendo de la capa de datos el cuello de botella decisivo en sistemas de alta demanda.

### 4.1 Connection Pooling & Disciplina de Consultas
- Cada conexión activa consume RAM y procesos del sistema operativo en la base de datos. Funciones serverless o cientos de contenedores abriendo conexiones TCP/TLS directas agotan `max_connections` rápidamente.
- Implementar **Pooling en Modo Transacción** (`PgBouncer` / proxies de pool) entre la flota y la base primaria para multiplexar miles de clientes efímeros sobre conexiones acotadas de worker ($2 \times \text{núcleos CPU} + \text{factor de disco}$).
- Eliminar amplificación $N+1$ mediante joins por lotes, data loaders e índices compuestos cubiertos ($\mathcal{O}(\log n)$).

### 4.2 Réplicas de Lectura & Consistencia Read-Your-Own-Writes
- Descargar consultas analíticas, listados y rutas intensivas en lectura hacia **Réplicas de Lectura** asíncronas.
- **Garantía Read-Your-Own-Writes:** Para evitar lecturas desactualizadas justo tras una mutación del propio usuario, enrutar sus lecturas inmediatamente posteriores al primario (o validar un marcador mínimo de LSN) durante la ventana de retraso de replicación.

### 4.3 Sharding Horizontal & Estrategias de Particionamiento (Kleppmann, 2017)
Cuando el escalado vertical y las réplicas saturan en IOPS de escritura o almacenamiento, particionar datos entre shards independientes:
- **Particionamiento por Hash:** Aplica hash determinístico sobre una clave de alta cardinalidad (`tenant_id`, `account_id`) asegurando distribución uniforme de escrituras.
- **Particionamiento por Rango / Series Temporales:** Partición por ventanas monotónicas (tablas mensuales de libro mayor), permitiendo *partition pruning* y archivado $\mathcal{O}(1)$ sin coste de `VACUUM`.
- **Invariante de Co-localización:** Elegir claves de shard que mantengan las fronteras transaccionales dentro de un solo shard; los joins distribuidos y bloqueos 2PC entre shards reintroducen colapso de coherencia $\kappa$.

---

## 5. Desacoplamiento Asíncrono, Backpressure & Autoescalado Elástico

### 5.1 Nivelación de Carga por Colas & Backpressure
Los picos de tráfico superan a menudo la capacidad síncrona de escritura en base por $10\times$ a $100\times$.
- **Load Leveling:** Desacoplar la aceptación en borde del procesamiento pesado persistiendo comandos en streams particionados (Kafka, SQS, RabbitMQ) con garantías de **Transactional Outbox** y concurrencia acotada en consumidores.
- **Backpressure & Descarte Adaptativo (Load Shedding):** Colas sin límite convierten picos temporales en caídas por OOM y latencia infinita ($W = L / \lambda$). Imponer **límites estrictos de cola**, rechazar exceso temprano en el borde con `HTTP 429 Too Many Requests` + `Retry-After` (con backoff exponencial y full jitter en clientes) y descartar primero cargas de baja prioridad para proteger transacciones esenciales.

### 5.2 Autoescalado Elástico Guiado por Señales
- **Más Allá de Promedios de CPU:** El uso promedio de CPU reacciona demasiado tarde ante saturación de sockets, espera de I/O o acumulación súbita en colas.
- **HPA / Escalado Guiado por Eventos (KEDA):** Activar autoescalado mediante **indicadores adelantados de la Ley de Little** — retraso de consumo en cola (consumer lag), concurrencia activa y saturación RED/$\mathcal{P}_{95}$ — combinado con imágenes precalentadas y readiness probes para absorber rampas de tráfico suavemente.
- **Dimensionamiento (VPA) & Multi-AZ:** Combinar escalado horizontal con recomendaciones VPA y distribución uniforme entre Zonas de Disponibilidad.

---

## 6. Invariantes Arquitectónicos & Anti-Patrones

### Invariantes Obligatorios
1. **Capa de Cómputo Stateless:** Las réplicas no retienen estado de sesión local; cualquier pod puede finalizarse o reemplazarse en cualquier instante sin perder sesiones activas.
2. **Colas Acotadas & Jitter Exponencial:** Toda cola interna, pool de workers y reintento HTTP impone capacidad máxima, timeout y backoff con jitter.
3. **Caché Protegida contra Stampede:** Las cachés críticas combinan invalidación con jitter de TTL y coalescencia singleflight para blindar el almacenamiento ante reinicios o expiraciones.
4. **Persistencia con Pool & Conciencia de Partición:** Las flotas concurrentes conectan vía poolers centralizados e indexan predicados alineados con la clave de partición.

### Anti-Patrones Prohibidos
- **Sesiones Sticky en Memoria:** Fijar usuarios a instancias específicas mediante cookies rompe despliegues rolling, drenajes canary y scale-in elástico.
- **Tormentas de Reintentos Sin Límite:** Reintentos síncronos sin backoff, jitter ni Circuit Breakers multiplican el tráfico hacia backends degradados en $3\times$ a $10\times$ (fallo metaestable).
- **Cachés sin Límite de Memoria ni Evicción:** Mapas en memoria sin cota (`OOMKilled`) o TTLs fijos sincronizados que provocan apagones periódicos en la base de datos.
- **Escalar Solo por Promedio de CPU:** Permitir que pools y colas de entrada se saturen mientras la CPU permanece ociosa esperando I/O externo.

---

## 7. Referencias Académicas & Seminales

- **Abbott, M. L., & Fisher, M. T. (2015).** *The Art of Scalability: Scalable Web Architecture, Processes, and Organizations for the Modern Enterprise* (2nd ed.). Addison-Wesley. ISBN: `978-0134032801`.
- **Gunther, N. J. (2008).** *A General Theory of Computational Scalability Based on Rational Functions*. arXiv:0808.1431. DOI: `10.48550/arXiv.0808.1431`.
- **Karger, D., Lehman, E., Leighton, T., Panigrahy, R., Levine, M., & Lewin, D. (1997).** *Consistent Hashing and Random Trees: Distributed Caching Protocols for Relieving Hot Spots on the World Wide Web*. ACM STOC '97, 654–663. DOI: `10.1145/258533.258660`.
- **Kleppmann, M. (2017).** *Designing Data-Intensive Applications: The Big Ideas Behind Reliable, Scalable, and Maintainable Systems*. O'Reilly Media. ISBN: `978-1449373320`.
- **Little, J. D. C. (1961).** *A Proof for the Queuing Formula: $L = \lambda W$*. Operations Research, 9(3), 383–387. DOI: `10.1287/opre.9.3.383`.
- **Mitzenmacher, M. (2001).** *The Power of Two Choices in Randomized Load Balancing*. IEEE Transactions on Parallel and Distributed Systems, 12(10), 1094–1104. DOI: `10.1109/71.963420`.
