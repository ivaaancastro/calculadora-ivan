# Spec · Consulta ligera de actividades (P5 de B8a)

## 1. Identificación
- **ID:** `fix-actividades-ligeras`
- **Título:** La consulta ligera de `activities` no trae la polilínea ni columnas sin uso
- **Autor:** Claude Code
- **Fecha:** 2026-12-02
- **Estado:** implementada (2026-12-02). Ahorro medido ≈ 0,33 MB; hook sin react-query (los tests del detalle no tienen provider)

## 2. Objetivo
Recortar ≈ 0,4 MB del arranque (informe B8a, recorte P5): la consulta de la fase 1 de `useActivitiesQuery`
deja de pedir `map_polyline` y las columnas que ninguna pantalla lee, y el detalle de actividad pide la
polilínea de esa actividad al abrirse. Lo que se ve (mapa del detalle, cifras, listas) no cambia.

## 3. Contexto y hallazgos
`LIGHT_COLS` (`src/hooks/queries/useActivitiesQuery.ts:20`) pide 18 columnas de las 533 actividades.
`map_polyline` (ruta codificada de Strava) es la más pesada. Búsqueda en `src/` (sin tests):

| Columna | Lectores | Decisión |
|---|---|---|
| `map_polyline` | `ActivityDetailPage.jsx:55,76`, `MapTab.jsx:11` (solo el detalle) | **Fuera de la ligera**; se pide en el detalle |
| `description` | **Ninguno** para actividades reales. Los `.description` de `calendarEngine`, `tssEngine` y `CalendarMonthView` son de *planificados* (`act.isPlanned`, `plan.description`). Solo se escribe al sincronizar con Strava (`useStravaSync.js:210`) | **Fuera** (confirmado) |
| `notes`, `effort_perceived`, `created_at` | Ninguno en `src/` | **Fuera** |
| `user_id`, `strava_id`, `name`, `hr_avg`, `watts_avg`, `speed_avg`, `elevation_gain`, `calories`, … | Varios | Se quedan |

No se toca la base de datos: las columnas siguen existiendo y escribiéndose.

## 4. Requisitos funcionales
- **RF-1.** `LIGHT_COLS` no incluye `map_polyline`, `description`, `notes`, `effort_perceived` ni `created_at`.
- **RF-2.** Nuevo hook `useActivityPolyline(activity)` (react-query, clave `['activity-polyline', id]`,
  `select('map_polyline').eq('id', id).single()`, `staleTime: Infinity`). Solo consulta si
  `activity.map_polyline === undefined` (fila de la consulta ligera). Si la fila ya trae el campo
  (alta o sincronización recién hecha, tests), no hay petición.
- **RF-3.** `ActivityDetailPage` usa `activity.map_polyline ?? polyline` para `hasGps` y para
  `InteractiveMap`/`MapTab`. Mientras llega, la pantalla ya enseña el esqueleto de carga de streams;
  si la polilínea llega más tarde que los streams, la pestaña «Mapa» aparece cuando llega (sin parpadeo
  del resto). Un fallo de la petición equivale a «sin polilínea» (cae a `latlng` de streams, como hoy).
- **RF-4.** Ningún cambio en cifras, listas ni mapas con datos iguales; miniaturas: no hay ninguna que use
  la polilínea (solo `ActivityMap`, en el detalle).

## 5. Fuera de alcance
Bienestar (P1), `MainTabsView` (P2), streams (P3), paginación (P7).

## 6. Criterios de aceptación
1. La petición de arranque a `activities` no lleva ninguna de las 5 columnas (test sobre `useActivitiesQuery`).
2. Abrir el detalle de una actividad con polilínea (y sin streams) pinta el mapa tras una petición
   `select=map_polyline&id=eq.<id>` (E2E `detail-map.spec.js` en verde sin cambios de aserciones).
3. Una actividad sin ruta (`''`/null) no muestra la pestaña Mapa ni da error.
4. Tamaño de la respuesta ligera medido con `mockApp` o con datos reales de solo lectura: se informa en el PR.
5. `npm run verify` y CI en verde.

## 7. Riesgos
- **Bajo:** una vista futura que lea `activity.map_polyline` de la lista no la tendría. Se documenta en
  `metricas.md`/comentario de `LIGHT_COLS`.
- Una petición extra (~ unos KB) al abrir cada detalle; compensa los ≈ 0,4 MB de cada arranque.
- Mapa que tarda un poco más en la primera apertura (la petición es pequeña y paralela a los streams).
