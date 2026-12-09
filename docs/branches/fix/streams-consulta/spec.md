# Spec — Streams en su propia consulta (B8a · P3)

## 1. Identificación
- Rama: `fix/streams-consulta` (desde `develop`). Tipo: `perf` (con arreglo de S2).
- Origen: informe B8a (`docs/branches/docs/auditoria-datos/informe.md`), recorte P3, aprobado por el usuario.
- Archivos principales: `src/hooks/queries/useActivitiesQuery.ts`, nuevo `src/hooks/queries/useActivityStreamsQuery.ts`, `src/hooks/useActivitiesData.js`, `src/hooks/useStravaSync.js`.
- Fuera de alcance: **P4** (pedir solo `time,heartrate,watts,velocity_smooth`), que tocará el `select` de la nueva consulta; P8 (IndexedDB).

## 2. Objetivo
1. Que los `streams_data` dejen de colgar de la consulta `['activities']` y vivan en su propia caché de TanStack Query.
2. Que **un refetch de actividades (alta manual, sync, `invalidateQueries`) no descarte ni vuelva a descargar los streams ya cargados**, ni los de 95 días ni los históricos (arregla S2: 533/533 → 68/534 tras un alta).

## 3. Contexto
Hoy `useActivitiesQuery` mezcla todo en una caché: su `queryFn` lanza la fase 2 (streams de 95 días, con `setTimeout` de 500 ms) y `loadHistoricalStreams` inyecta los antiguos con `setQueryData(['activities'], …)`; `useStravaSync` también escribe ahí (`fetchActivityStreams`, deep sync). Cada refetch devuelve la lista ligera con `streams_data: null`, así que borra los históricos y relanza los 7,7 MB de la ventana. Además `hasLoadedHistoricalStreams` queda en `true` en un `useState`, por lo que «Todo» no los vuelve a pedir tras el borrado.

## 4. Requisitos funcionales
- RF-1: `useActivitiesQuery` pide solo columnas ligeras; ya no lanza la fase 2 ni toca `streams_data` (las filas siguen exponiendo `streams_data: null` hasta que se combinan).
- RF-2: nueva consulta `['activity-streams','recent']`: streams de los últimos 95 días (`streamsWindowStart(todayKey())`), activa cuando las actividades han cargado (`enabled`), sin el `setTimeout`. Devuelve `Record<id, streams_data>`.
- RF-3: nueva consulta `['activity-streams','historical']`: streams anteriores al corte, **bajo demanda** (`enabled` al llamar a `loadHistoricalStreams`), `staleTime: Infinity`. Sustituye a los `useState` `isLoadingHistoricalStreams`/`hasLoadedHistoricalStreams` (`isFetching` / `isSuccess`). Misma API pública de `useActivitiesData` (`loadHistoricalStreams`, `isLoadingHistoricalStreams`, `hasLoadedHistoricalStreams`).
- RF-4: las claves de streams **no cuelgan de `['activities']`**, para que `invalidateQueries({queryKey:['activities']})` no las alcance.
- RF-5: `useActivitiesData` expone `activities` ya combinadas (`{...a, streams_data}` donde haya streams). Ninguna pantalla cambia su contrato: siguen leyendo `activity.streams_data`.
- RF-6: escrituras puntuales (`fetchActivityStreams` del detalle y deep sync de `useStravaSync`) escriben en la caché de streams (`setQueryData` en la clave `recent`, fusionando por id) en vez de en `['activities']`.
- RF-7: tras un deep sync o alta que añade actividades nuevas se invalida solo `['activity-streams','recent']` (y la consulta de actividades como hoy), sin tocar la histórica.
- RF-8: borrar una actividad/BD no deja streams huérfanos visibles: la combinación se hace por id sobre la lista, y `clearDbMutation` vacía las cachés de streams.
- RF-9: un fallo de la consulta de streams no rompe la app (la lista sigue; se avisa con `console.warn` como hoy y no hay `throw` hacia la UI).

## 5. Criterios de aceptación
- CA-1: tras un `refetch`/`invalidate` de `['activities']`, las actividades conservan `streams_data` (recientes e históricos) y **no se repite la petición** `id,streams_data` (E2E y test unitario).
- CA-2: «Todo»/1 año cargan la histórica una sola vez; tras un refetch de actividades no se vuelve a pedir ni se pierde.
- CA-3: cifras de TSS/PMC, curvas de potencia/MMP y detalle idénticas a las de hoy con los mismos datos.
- CA-4: `npm run verify` en verde; E2E de los specs afectados en verde; CI < 5 min.
- CA-5: revisión visual a 390 y 1440 px (claro/oscuro) de Panel, Estadísticas (rango «Todo») y detalle: sin diferencias.
- CA-6: en el PR, medición de peticiones `id,streams_data` tras un alta manual: antes 1 (7,7 MB) por refetch; después 0.

## 6. Diseño técnico
- `useActivityStreamsQuery.ts` (nuevo): `useActivityStreamsQuery({ enabled })` → `{ streamsById, loadHistoricalStreams, isLoadingHistoricalStreams, hasLoadedHistoricalStreams }`. Dos `useQuery` con `select id,streams_data`, `.eq('user_id')`, `.gte/.lt('date', cutoff)`, `.not('streams_data','is',null)`; `staleTime` largo (30 min la reciente, `Infinity` la histórica); mapa por id con `useMemo` que une ambas.
- `useActivitiesData`: `activities = useMemo(base.map(a => streamsById[a.id] ? {...a, streams_data: streamsById[a.id]} : a))`. La combinación solo se recalcula cuando cambia la lista o el mapa.
- `useStravaSync`: dos `setQueryData` → helper `setActivityStreams(queryClient, id, streams)` exportado desde el hook nuevo; la invalidación de tras el sync añade la clave de streams recientes.
- Se mantiene el corte de 95 días (`streamsWindowStart`); P4 cambiará después el `select` en un solo sitio.
- Riesgo de identidad: cada actividad con streams es un objeto nuevo cuando llega el mapa (hoy ocurre igual con el `setQueryData`); memoizar por mapa evita recomputos extra.

## 7. Pruebas
- Unitaria (`useActivityStreamsQuery.test`): con cliente real y `supabase` simulado, refetch de actividades no vacía streams ni repite la petición; la histórica se pide una vez; `setActivityStreams` fusiona.
- Actualizar `useActivitiesDataDelete.test.jsx` (mock del hook nuevo) y `lightColumns.test.js` si procede.
- E2E: añadir a `wellness-una-consulta`‑estilo un caso (p. ej. en `dashboard.spec.js`): alta manual → no hay segunda petición `id,streams_data` y el TSS no cambia. Ejecutar: `dashboard`, `stats`, `metrics`, `detail-map`, `detail-charts`, `strava`, `carga`, `activities`, `mobile`. Ajustar `mockApp.js` si la fase histórica (`lt.`) debe responder.
- Revisión visual por ojo (sin capturas comparadas).

## 8. Notas y riesgos
- R1: orden de carga: `recent` espera a que la lista cargue para no competir con el primer render (igual que el `setTimeout` actual).
- R2: `useSportPresence` cuelga de `['activities']` y se recalcula al invalidar; no depende de streams en caché (pide a la base), sin cambio.
- R3: la histórica se queda en memoria durante la sesión; se limpia en logout (`queryClient.clear()`).
