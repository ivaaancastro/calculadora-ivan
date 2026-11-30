# Tareas — Potencia y picos por tiempo real

Aprobada por el usuario el 2026-11-28 (D1–D5 como se recomiendan).

- [x] Tests en rojo (`streamTime.test.js`, `potenciaTiempoReal.test.js`)
- [x] `src/utils/streamTime.js`
- [x] NP de `tssEngine.ts` con el umbral común y exportada
- [x] Bloque de potencia de `useActivityMetrics.js`
- [x] `fitnessStatsEngine.ts` y `useFitnessAnalytics.js`
- [x] `metricas.md`, `CHANGELOG.md`, `MEMORY.md`
- [x] `npm run verify`, E2E y revisión de cifras renderizadas (Playwright)
- [x] PR a `develop` (#189, sin mergear)
- [x] FC: el pico admite paradas cortas con ≥ 90 % de la ventana con pulso (aprobado el 2026-11-30)

## Seguimiento (D4, fix aparte tras B2 PR 2)
VO2máx «estado estable», desacople y EF, efecto anaeróbico, pendiente de subidas, medias de vuelta y cadencia.
