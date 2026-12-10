# Tareas · beneficio-coach

Decisiones: D1–D7 = A (aprobadas 2026-12-10); D8 = A asumida. Detalle de cada tarea en `plan.md` §2. Un PR por bloque, en serie, desde `develop`.

## PR 1 · Cálculo (`feat/beneficio-calculo`)
- [ ] 1. Línea base del diagnóstico con más actividades (solo lectura, sin datos personales)
- [x] 2. Pruebas T1–T15 con fixtures sintéticas; verlas fallar contra el motor actual
- [x] 3. `src/utils/trainingBenefit.ts` (timeInZones, aerobicEffect, anaerobicEffect, classifyBenefit, loadWarning, modo estimado en minutos)
- [x] 4. Adaptador en `calculateTrainingEffect` / `useActivityMetrics`; eliminar EPOC y `peakEpoc`
- [x] 5. Glosario: 7 etiquetas, «Estimado», «Carga muy alta» + trinquete
- [x] 6. Calibración manual contra los criterios de §10 (solo lectura; corte de Umbral subido de 30 % a 40 %; ver PR #236)
- [x] 7. `npm run verify`

## PR 2 · Coach (`feat/coach-resumen`)
- [x] 1. `sessionContext.js`
- [x] 2. `coachSummary.js`
- [x] 3. Pruebas del coach (sin contradicciones, 2–4 frases ≤ 280, siempre «Para mañana»)
- [x] 4. `useActivityMetrics`: `fitnessAnalysis` → `{ summary, tomorrow }`
- [x] 5. Retirar `coachInsights.js`
- [x] 6. `npm run verify`
- Notas: la serie del PMC y las actividades llegan al detalle (`pmcSeries`, `activities`) para el contexto; observación del coach limitada a la deriva del pulso (la caída de ritmo en la 2.ª mitad queda fuera). La tarjeta del coach se adapta lo mínimo a `{ summary, tomorrow }`; el rediseño es del PR 3.

## PR 3 · Interfaz (`feat/beneficio-ui`)
- [x] 1. `AnalysisSidebar.jsx`: chip, medidores, «Estimado», sin EPOC, tarjeta del coach
- [x] 2. Revisión visual 390/1440 px, claro/oscuro, 5 casos de §10
- [x] 3. Reglas de diseño de `docs/design/forma.md`; sin tocar archivos de `ui-menores`
- [x] 4. E2E solo si cambian los `data-*`
- [x] 5. `npm run verify`
- Notas: sin cambios en los `data-*` existentes (se añaden `notes`, `estimated`, `high-load`), así que no se amplían los E2E. Revisión visual con el mock de E2E en 390 y 1440 px, claro y oscuro: fuerza, sin etiqueta, chip largo y notas.

## Cierre
- [x] CHANGELOG.md, MEMORY.md, spec marcada como implementada
