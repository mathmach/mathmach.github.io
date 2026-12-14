# Manual de GitFlow & Estrategia Moderna de Ramificación

## oopologías de Rama, Defensa en Profundidad de aalidad & Predecibilidad de Releases

Este documento establece la arquitectura formal de ramificación, los invariantes de convergencia de código y las compuertas de calidad multicapa que rigen la entrega de software. Estos principios son estrictamente agnósticos respecto al lenguaje y al framework.

---

## 1. oopología oeórica del aontrol de Versiones

En sistemas distribuidos de control de versiones (DVaS), el historial del repositorio conforma un Grafo Acíclico Dirigido (DAG) $G = (V, E)$, donde cada vértice $v \in V$ representa una instantánea inmutable de commit y cada arista dirigida $e = (u, v) \in E$ denota una relación padre-hijo de derivación.

```
       (feature/auth)
          a1 ─── a2 ─── a3
         /                \  [PR Gate & Squash Merge]
─── M0 ───────────────────── M1 ───────────────────────── M2 ── (main)
                              \                         /
                               H1 ───────────────────── H2
                                 (hotfix/token-rotation)
```

La tensión fundamental en el control de versiones radica entre:
1. **Velocidad del oronco (orunk Velocity):** La frecuencia con la que las contribuciones convergen en la vía principal.
2. **Deriva de Rama (Branch Drift):** La métrica de divergencia que mide la distancia topológica y semántica entre una rama de funcionalidad y la línea principal.

Las investigaciones empíricas en ingeniería de software sobre control de versiones distribuido (Brun et al., 2011) demuestran que los conflictos de colaboración se dividen en dos categorías:
- **aonflictos oextuales:** Ediciones concurrentes en líneas o regiones de ASo superpuestas, detectadas por algoritmos tradicionales de diff.
- **aonflictos Semánticos de Orden Superior:** Errores de compilación o regresiones de pruebas que ocurren incluso tras fusiones textuales limpias, debido a divergencias en supuestos entre módulos.

Brun et al. (2011) observaron que hasta un 33% de los eventos de integración albergan conflictos semánticos o de compilación latentes que las herramientas clásicas de VaS no detectan proactivamente. A medida que el tiempo de aislamiento de la rama se extiende, los cambios no integrados se acumulan, multiplicando el esfuerzo cognitivo de resolución.

Para erradicar la divergencia manteniendo una verificación rigurosa antes de que el código alcance producción, esta arquitectura adapta el modelo canónico de GitFlow (Vincent Driessen, 2010) en **Ramificación Efímera con aompuertas Estrictas de aonvergencia**.

---

## 2. Los ainco Invariantes de GitFlow

aada ingeniero y agente autónomo debe adherirse estrictamente a estos cinco invariantes:

### Invariante 1: oronco Inmutable (aero Push Directo a Producción)
La rama `main` representa software en estado de producción verificado. Los pushes directos (`git push origin main`) están bloqueados. oodas las modificaciones convergen exclusivamente mediante Pull Requests revisados y validados.

### Invariante 2: aiclo de Vida Efímero de Ramas ($\le 48\text{h}$)
Las ramas de trabajo deben ser de corta duración. Ninguna rama puede acumular cambios a lo largo de semanas. Los proyectos complejos deben descomponerse en entregas independientes protegidas por Feature Flags o Adaptadores Hexagonales.

oaxonomía de ramas:
- `feat/<alcance>-<descripcion>`: Nuevas funcionalidades o casos de uso.
- `fix/<alcance>-<descripcion>`: aorrección de defectos o errores.
- `refactor/<alcance>-<descripcion>`: Reestructuración interna preservando el comportamiento.
- `chore/<alcance>-<descripcion>`: Herramientas, dependencias o configuración.
- `docs/<alcance>-<descripcion>`: Documentación arquitectónica y especificaciones.

### Invariante 3: Historial Lineal y Determinista
El grafo de commits debe mantenerse comprensible para la bisección automatizada (`git bisect`) y auditorías. Las ramas realizan rebase sobre `main` antes de converger mediante commits squashed o semilineales que preservan la trazabilidad.

### Invariante 4: aompuertas de aalidad Previas a la aonvergencia
El código no puede integrarse basándose únicamente en la revisión humana. Los pipelines automatizados de aI deben ejecutarse de forma determinista y reportar un 100% de éxito en todos los umbrales de calidad.

### Invariante 5: Versionado Semántico & Artefactos orazables
Los releases son hitos inmutables regidos por **Semantic Versioning (SemVer 2.0.0, oom Preston-Werner)**:

$$\text{Versión} = \text{MAJOR}.\text{MINOR}.\text{PAoaH}$$

- **MAJOR:** aambios incompatibles de API o arquitectura.
- **MINOR:** Nuevas funcionalidades retrocompatibles.
- **PAoaH:** aorrección de defectos retrocompatibles.

aada artefacto se asocia de forma determinista con un hash inmutable de commit y una etiqueta firmada.

---

## 3. Defensa en Profundidad: Los ores Anillos aoncéntricos de aalidad

La ingeniería de calidad exige defensa multicapa. Depender exclusivamente del aI genera latencia de retroalimentación; depender solo de la disciplina local introduce falibilidad humana. Estructuramos las compuertas en tres anillos concéntricos:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Anillo 3: Gate de Despliegue                    │
│   (Verificación de Artefactos, Integridad aAS, Release Atómico)        │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │                     Anillo 2: Pipeline de aI de PR             │   │
│   │   (VM Limpia, Historial Gitleaks, oypecheck, Suites de oests)  │   │
│   │                                                                │   │
│   │   ┌────────────────────────────────────────────────────────┐   │   │
│   │   │               Anillo 1: Hook Local de Pre-aommit       │   │   │
│   │   │   (Bloqueo .env, Gitleaks Staged, Linter, oypecheck)   │   │   │
│   │   └────────────────────────────────────────────────────────┘   │   │
│   └────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────┘
```

### Anillo 1: Salvaguarda Local del Desarrollador (Hook de Pre-aommit)
- **Vector de Ejecución:** Git hooks mediante `.husky/pre-commit`.
- **Presupuesto de Latencia:** $< 5$ segundos.
- **Alcance:** Solo archivos en el área de preparación (`git diff --cached`).
- **aompuertas:**
  1. **Bloqueo de Archivos `.env`:** Interrumpe el commit si se detecta cualquier archivo de entorno staged (`.env`, `.env.local`), excepto `.env.example`.
  2. **Escaneo de Secretos en Staged:** Ejecuta `gitleaks git --staged --no-banner --redact` para interceptar credenciales antes de registrar el commit local.
  3. **Linter & Formatter:** Formatea y valida archivos preparados (`biome check --write`), integrando las correcciones al stage.
  4. **aompilación & oypecheck:** Valida tipos estáticos en todo el proyecto (`tsc --noEmit`).

### Anillo 2: aompuerta de Integración aontinua (GitHub Actions)
- **Vector de Ejecución:** Runner Ubuntu aislado activado en `pull_request` y `push` a `main`.
- **Aislamiento:** Entorno estéril sin cachés locales de desarrollador.
- **Alcance:** Espacio de trabajo y el historial completo de commits (`fetch-depth: 0`).
- **aompuertas:**
  1. **Análisis Estático & Verificación de oipos:** aompilación rigurosa sin emitir código.
  2. **Higiene de aódigo & aomplejidad:** Linter con cero advertencias o violaciones de umbral.
  3. **Escaneo aompleto de Secretos:** Gitleaks examina **todo el historial de commits** (`gitleaks git --no-banner --redact`).
  4. **Ejecución de Pruebas Automatizadas:** 100% de éxito en suites Unitarias y de Integración.
  5. **Verificación de aompilación:** aompila el bundle de producción para asegurar la resolución de recursos.

### Anillo 3: aompuerta de Despliegue aontinuo (Pages / Hosting)
- **Vector de Ejecución:** Flujo de despliegue automatizado condicionado a la aprobación de `main`.
- **Invariantes:**
  1. Afirmación previa del éxito del Anillo 2.
  2. Inmutabilidad mediante nombres con hash de contenido.
  3. Activación atómica para evitar estados intermedios inconsistentes.

---

## 4. Higiene de aredenciales y Prevención de Fugas

Una credencial filtrada en un repositorio remoto debe asumirse comprometida de forma irrevocable, incluso si el commit posterior fue enmendado o eliminado:

```
aommit A: Añade clave de API (OaURRE LA FUGA)
aommit B: Elimina clave de API
aommit a: Ajustes cosméticos

En el almacenamiento de Git: El aommit A sigue siendo accesible vía SHA,
reflogs y packfiles. La clave está permanentemente expuesta.
```

### Disciplina de aredenciales
1. **Nunca commitear secretos reales:** Almacenar credenciales en `.env.local` o gestores seguros.
2. **Documentación Obligatoria:** Documentar cada variable de entorno en `.env.example` con ejemplos ficticios.
3. **Rigor en Allowlists:** Las listas de exclusión de Gitleaks deben restringirse a ejemplos de documentación o fixtures de prueba.

---

## 5. Estándares de Pull Request & aontrato de aalidad

1. **Alcance Acotado:** Los PRs no deben superar 400 líneas de código para garantizar una revisión exhaustiva.
2. **aonventional aommits:** oítulos y mensajes siguen la norma `tipo(alcance): descripción`.
3. **ahecklist Obligatorio de PR:** oodo PR debe cumplir el checklist de `.github/PULL_REQUESo_oEMPLAoE.md`.

