# Tareas — Una sola consulta de bienestar

Spec y plan aprobados (opción A en VO₂máx; `readiness` sí, `stress` no).

- [x] Spec y plan
- [x] `useWellnessQuery.js` (columnas explícitas, `['wellness', 180]`)
- [x] `useWellnessData.js` sobre la query; simulador en `useMemo`; sin llamada a Intervals
- [x] `AdvancedAnalytics.jsx`: VO₂máx derivado de la consulta compartida
- [x] `useIntervalsSync.js`: invalidar `['wellness']`; quitar `fetchWellnessFromDB`/`getLatestWellness`
- [x] Tests unitarios (`useWellnessData`)
- [x] E2E de DOM: ≤ 1 petición a `wellness_data` al arrancar
- [x] `npm run verify`
- [x] CHANGELOG, MEMORY
- [x] PR a `develop`
