# Plan — Una sola consulta de bienestar

Ver `spec.md`. Tamaño S. Sin migración. Sin tocar `activities`, streams ni `MainTabsView.jsx`.

1. **`src/hooks/queries/useWellnessQuery.js`** (nuevo): `fetchWellnessRows(days)` con columnas explícitas + `useWellnessQuery()` (`['wellness', 180]`, `staleTime` 30 min, `retry` según default). Exporta `WELLNESS_KEY` y `WELLNESS_COLS`.
2. **`useWellnessData.js`**: sustituye `useEffect/useState` por la query; mapa BD→modelo en un `useMemo`; si no hay filas, `buildSimulatedWellness` en `useMemo([rows, settings, dailyTSS])`; se elimina la rama Intervals directa. Misma API (`wellnessData, loading, error, dailyTSS`).
3. **`AdvancedAnalytics.jsx`**: quita `fetchLatestWellnessRow` y su `useEffect`; calcula `garminVo2max` con `useWellnessQuery` (según decisión 1).
4. **`useIntervalsSync.js`**: invalidar `['wellness']` al terminar `syncAll`; retirar `fetchWellnessFromDB`/`getLatestWellness` si no tienen usos.
5. **Tests**: unit de `useWellnessData` (una llamada con dos instancias, columnas, sin fetch a Intervals, simulador estable); ajustar mocks de los tests existentes si hace falta. E2E de DOM: contar peticiones a `wellness_data` con `mockApp` en 390/1440 (en `e2e/carga.spec.js` o spec nuevo pequeño).
6. **Verificar**: `npm run verify`.
7. **Registrar**: `CHANGELOG.md`, `MEMORY.md` (una línea), `tasks.md` marcado; PR a `develop`.

Riesgos: bajo. El simulador usa `Math.random`: se memoriza por `[rows, dailyTSS, settings]` (antes se regeneraba también al cambiar `settings`/actividades); sin cambio perceptible.
Ahorro esperado: −5 peticiones y ≈ −0,3 MB por arranque; −2 peticiones por actividad en deep sync.
