# Plan — Beneficio de la sesión y resumen del coach

> Deriva de `spec.md` (misma carpeta) y de `MEMORY.md`. **No se crea `tasks.md` ni se escribe código de producción hasta que el usuario apruebe spec y plan** (AGENTS §2, paso 3).

## 0. Lectura previa
- `MEMORY.md` y `AGENTS.md` leídos. Reglas que condicionan el plan: un dato, un sitio y nombres solo desde `utils/glossary.js` (B6); una sola fuente de TSS y zonas (`tssEngine`, `zones.js`, B1); potencia/ritmo/FC por deporte (B7, `useSportPresence`); streams parciales al arrancar (B8a P4, `partialStreams.ts`); el beneficio solo se nombra en la tarjeta de impacto.
- Rama de la spec: `feat/beneficio-coach`, PR de solo documentación a `develop`. Las ramas de implementación salen de `develop` ya actualizado.

## 1. División en PR pequeños (en serie)
| PR | Rama | Contenido | Depende de |
|----|------|-----------|-----------|
| **0** | `feat/beneficio-coach` (este) | `spec.md` y `plan.md` | — |
| **1** | `feat/beneficio-calculo` | Modelo puro `trainingBenefit.ts` + 15 pruebas fijas + entradas del glosario + adaptador en `useActivityMetrics` y cambio mínimo de `AnalysisSidebar` (solo para que no se rompa). Retira la importación muerta de `AdvancedAnalytics.jsx`. | Aprobación de D1–D6 |
| **2** | `feat/coach-resumen` | `coachSummary.js` + `sessionContext.js` + pruebas; simplificar `fitnessAnalysis`; borrar `coachInsights.js` y su prueba. | PR 1 (usa sus etiquetas) y D7–D8 |
| **3** | `feat/beneficio-ui` | Tarjeta del detalle: chip, medidores con «—», marca «Estimado», coach de un párrafo + «Para mañana»; capturas 390/1440 claro/oscuro; E2E solo si cambia el DOM. Puede fusionarse con el PR 2 si el cambio de interfaz es pequeño. | PR 2 |
| 4 (opcional) | `docs/beneficio-coach-cierre` | `CHANGELOG`, `MEMORY.md`, spec marcada como implementada, nota en `docs/architecture/metricas.md` («Beneficio de la sesión»). | PR 3 |

Cada PR a `develop`, Conventional Commits (`feat(actividades): …`, `test(…)`, `docs(…)`), CI < 5 min, **sin mergear sin autorización explícita del usuario**. Una sesión por fase (AGENTS §8).

## 2. Tareas por PR (borrador; se convertirán en `tasks.md` tras la aprobación)

### PR 1 · Cálculo
1. Reproducir el diagnóstico de la spec (§4.2) con **más** actividades en solo lectura y dejarlo como línea base en la descripción del PR (sin datos personales).
2. Escribir primero las pruebas T1–T15 (generadores de series sintéticas en `src/__tests__/unit/fixtures/sessions.js`); verlas fallar contra el motor actual.
3. `src/utils/trainingBenefit.ts`: constantes nombradas (`L0`, `FORM_REF_CTL`, cortes de minutos, pesos), funciones `timeInZones`, `aerobicEffect`, `anaerobicEffect`, `classifyBenefit`, `loadWarning`.
   - Zonas desde `zones.js`, TSS desde `calculateActivityTSS`, tiempo ponderado con `streamTime.js`.
   - Filtro de FC fuera de 30–230 lpm y saltos de > 40 lpm/s.
   - Modo estimado (sin streams) con la duración **en minutos** (arregla F8).
4. Adaptador: `calculateTrainingEffect` devuelve la forma que ya consume `useActivityMetrics` (más `confidence` y `loadWarning`) o se sustituye su uso; eliminar el EPOC y `peakEpoc` (D6).
5. Glosario: 7 etiquetas + explicación + «Estimado» + «Carga muy alta»; trinquete en `glossary.test.js` contra cadenas a mano.
6. Calibración manual: repetir la consulta de solo lectura y comprobar los criterios de §10 de la spec; ajustar constantes (no los casos).
7. `npm run verify`.

### PR 2 · Coach
1. `sessionContext.js`: Fitness, Fatiga, Forma de la víspera, carga de 7 días, días duros seguidos y TSS típico por deporte (mediana de 6 semanas) a partir de `calculatePMC`/`load.js`/`dates.js`; sin consulta nueva.
2. `coachSummary.js`: banco de frases, reglas de §8.1–8.3, tabla de «mañana» de §8.2, límites de §8.4.
3. Pruebas: por etiqueta × contexto (sin contradicciones), sin cifras visibles, 2–4 frases ≤ 280 caracteres, siempre «Para mañana», sin contexto.
4. `useActivityMetrics`: `fitnessAnalysis` → `{ summary: string[], tomorrow: string }`; borrar `title`, `score`, `conclusion`, `nextStep`.
5. Quitar `coachInsights.js`; `repeatsImpact` deja de hacer falta (el coach no nombra el beneficio) pero se mantiene como defensa si la prueba de §8.4 lo cubre.

### PR 3 · Interfaz
1. `AnalysisSidebar.jsx`: chip, medidores (`null` → «—» con popover), «Estimado», quitar «EPOC … ml», tarjeta del coach de un párrafo y «Para mañana».
2. Revisión visual en el navegador integrado (puerto 5180) con datos reales o `mockApp.js`: capturas antes y después en 390 y 1440 px, claro y oscuro, de los 5 casos de la spec (§10).
3. Reglas de diseño: `docs/design/forma.md` (textos ≥ 11 px, objetivos ≥ 44 px, sin desbordes). Sin tocar los archivos de la sesión `ui-menores`.
4. E2E solo si cambian los `data-*`.

## 3. Verificación (AGENTS §8 bis)
- Local: `npm run verify` en cada cambio; E2E concreto solo con `npm run verify -- --e2e <spec>`.
- CI: `check` + `e2e` en cada PR (< 4 min).
- Visual: navegador integrado, 390 y 1440 px, claro y oscuro, sin capturas automáticas.

## 4. Riesgos y mitigaciones
Ver `spec.md` §13. Los dos principales: cortes sin calibrar (mitiga la prueba de calibración con datos reales) y que el usuario vea cambiar etiquetas de sesiones antiguas (es un cálculo en vivo; se avisa).

## 5. Orden de decisiones pendientes
D1 (escala 0–5), D2 (nombres) y D3 (qué se hace con Sprint/Sobre-esfuerzo) bloquean el PR 1; D4 (fuerza/Workout) y D5 (sin streams) afectan al diseño del PR 1; D6 (EPOC) es trivial; D7 y D8 bloquean solo el PR 2.

---
Versión: 0.1.0 — 2026-12-10
