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
- [ ] 1. `sessionContext.js`
- [ ] 2. `coachSummary.js`
- [ ] 3. Pruebas del coach (sin contradicciones, 2–4 frases ≤ 280, siempre «Para mañana»)
- [ ] 4. `useActivityMetrics`: `fitnessAnalysis` → `{ summary, tomorrow }`
- [ ] 5. Retirar `coachInsights.js`
- [ ] 6. `npm run verify`

## PR 3 · Interfaz (`feat/beneficio-ui`)
- [ ] 1. `AnalysisSidebar.jsx`: chip, medidores, «Estimado», sin EPOC, tarjeta del coach
- [ ] 2. Revisión visual 390/1440 px, claro/oscuro, 5 casos de §10
- [ ] 3. Reglas de diseño de `docs/design/forma.md`; sin tocar archivos de `ui-menores`
- [ ] 4. E2E solo si cambian los `data-*`
- [ ] 5. `npm run verify`

## Cierre
- [ ] CHANGELOG.md, MEMORY.md, spec marcada como implementada
