# Plan · Consulta ligera de actividades

Rama: `fix/actividades-ligeras` (renombrar la rama de trabajo; PR a `develop`).

## Pasos
1. Test de reproducción: la consulta de arranque no pide las 5 columnas (falla hoy).
2. `useActivitiesQuery.ts`: recortar `LIGHT_COLS` y actualizar el comentario de cabecera.
3. `src/components/activity/detail/useActivityPolyline.js`: hook de RF-2 (react-query).
4. `ActivityDetailPage.jsx` (`hasGps`, `routeMap`) y `MapTab.jsx`: usar la polilínea del hook.
5. `e2e/support/mockApp.js`: responder `select=map_polyline` con `id=eq.<id>`; la lista ligera ya no
   lleva la polilínea (filas de la API sin esas columnas, para que el E2E pruebe el camino real).
6. Pruebas: unit del hook (con y sin campo en la fila, error), integración del detalle (mapa aparece
   tras la petición; sin ruta no hay pestaña), E2E `detail-map` y `detail-by-sport` en verde.
7. `npm run verify`; `npm run verify -- --e2e detail-map`.
8. Navegador integrado con `mockApp.js`: el mapa del detalle se ve (captura a 390 y 1440 px).
9. CHANGELOG y MEMORY; commit `perf(actividades): consulta ligera sin polilínea ni columnas sin uso`;
   PR a `develop`, sin merge.

## Riesgos y comprobaciones
- Medir el ahorro real (bytes de la consulta antes/después) y reportarlo en el PR.
- No tocar wellness, `MainTabsView.jsx` ni la consulta de streams (otras sesiones).
