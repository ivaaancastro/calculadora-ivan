# Plan — Streams en su propia consulta (B8a · P3)

Sin decisiones abiertas para el PM; un solo PR, tras aprobar spec y plan.

## Tareas
1. `src/hooks/queries/useActivityStreamsQuery.ts`: consultas `recent` e `historical`, mapa unido, `setActivityStreams`, `loadHistoricalStreams`.
2. `useActivitiesQuery.ts`: quitar fase 2, `loadHistoricalStreams` y sus estados; `clearDbMutation` limpia también las cachés de streams.
3. `useActivitiesData.js`: componer `activities` con los streams; mantener la API pública.
4. `useStravaSync.js`: `fetchActivityStreams` y deep sync escriben en la caché de streams; invalidar solo `recent` tras el sync.
5. Tests unitarios nuevos y ajuste de los existentes (`useActivitiesDataDelete`, `lightColumns`).
6. `mockApp.js` y E2E: caso «alta manual no repite streams ni cambia el TSS»; correr dashboard, stats, metrics, detail-map, detail-charts, strava, carga, activities, mobile.
7. `npm run verify` (filtrado con `| tail`).
8. Revisión visual 390/1440, claro/oscuro, con `mockApp.js` (Panel, Estadísticas «Todo», detalle).
9. `CHANGELOG.md`, `MEMORY.md` (una línea), `tasks.md`.
10. Commits `perf(actividades): …` / `test(…)`, PR a `develop`; confirmar CI < 5 min. Sin merge.

Orden: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10. P4 queda fuera.
