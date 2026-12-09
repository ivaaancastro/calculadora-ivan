# Spec · B8a-P4 — Streams al arrancar: solo las 4 claves que se usan

## 1. Identificación
- Rama: `fix/streams-columnas` (desde `develop` @ 957e2cc, con P3 ya dentro)
- Origen: informe B8a (`docs/branches/docs/auditoria-datos/informe.md`, recorte P4)
- Archivos previstos: `src/hooks/queries/useActivityStreamsQuery.ts`, `src/components/activity/detail/useActivityStreams.js` (+ tests)

## 2. Objetivo
Al arrancar, la consulta de streams descarga por actividad solo `time`, `heartrate`, `watts` y `velocity_smooth` (en vez de todo `streams_data`: además altitud, latlng, cadencia, distancia y vueltas). El detalle sigue cargando el stream completo bajo demanda.

## 3. Contexto y evidencia
**Quién lee qué** (revisión de todo `src/`, sin tests):

| Consumidor | Claves de `streams_data` |
|---|---|
| `tssEngine` (TSS/NP) | `time`, `watts`, `heartrate` |
| `fitnessStatsEngine` (MMP/curva de potencia, récords, VO2, umbral, eficiencia) | `time`, `watts`, `heartrate`, `velocity_smooth` |
| `useFitnessAnalytics`, `loadDistribution`, `usePMCMetrics`, `ProfilePage` | `time`, `heartrate`, `watts`, `velocity_smooth` |
| `sportPresence` | existencia de `watts` |
| Detalle (`ActivityDetailPage`: gráficas, mapa, `useActivityMetrics`, vueltas) | `latlng`, `altitude`, `cadence`, `laps`, resto → **stream completo** |

Ninguna pantalla de lista/PMC/Perfil lee `altitude`, `latlng`, `cadence`, `distance` ni `laps`. Esas claves solo las usa el detalle, que ya pide el stream completo con `fetchActivityStreams`.

**Medición en Supabase (FORMA, solo lectura):** claves existentes: `altitude, cadence, distance, heartrate, laps, latlng, time, velocity_smooth, watts`. Últimos 95 días (68 actividades): JSON completo **7,60 MB** → solo las 4 claves **2,72 MB** (**−4,9 MB, −64 %**; el informe estimaba −5,0 MB). Pendiente de medir en un navegador real: bytes de red con gzip.

**Sintaxis:** PostgREST admite operadores JSON en `select` con alias: `select=id,time:streams_data->time,heartrate:streams_data->heartrate,watts:streams_data->watts,velocity_smooth:streams_data->velocity_smooth`. Comprobado contra la API de FORMA: HTTP 200, sin error de sintaxis, sin migración ni escritura. `->` devuelve el objeto JSON entero de esa clave (`{data, series_type, …}`), con la misma forma que `streams_data.time`; si falta, `null`.

## 4. Requisitos funcionales
- **RF-1** Las consultas `recent` e `historical` piden las 4 claves por ruta JSON en lotes de 40 y reconstruyen `{time, heartrate, watts, velocity_smooth}` omitiendo las `null` (así `streams_data?.watts` sigue siendo «hay potencia»).
- **RF-2** Estos objetos quedan marcados como **parciales** (un `WeakSet` exportado, `isPartialStreams`; sin claves extra en los datos).
- **RF-3** `useActivityStreams` (detalle) trata un stream parcial como «no cargado» y llama a `fetchStreams` (que ya lee `streams_data` completo, o lo baja de Strava, y lo guarda con `setActivityStreams`). Al reemplazar la caché el stream completo sustituye al parcial.
- **RF-4** La carga incremental no degrada: un stream completo ya en caché (por abrir un detalle) nunca se sustituye por uno parcial en un refetch; no se repite la descarga de ids ya conocidos.
- **RF-5** Sin cambios en lo que calculan PMC, TSS, curvas, récords, Perfil ni sync. El primer render del detalle de una actividad del arranque hace una petición de una fila (antes salía de caché).

## 5. Criterios de aceptación
- Al arrancar, las peticiones de streams llevan las rutas JSON y no `streams_data` entero.
- Abrir el detalle de una actividad reciente muestra mapa, altitud, cadencia y vueltas (stream completo), y volver al listado no pierde nada.
- Un refetch tras abrir el detalle no vuelve a pedir ni degrada esa actividad.
- Cifras de PMC/TSS/MMP/Perfil idénticas antes y después (tests de motores intactos).
- `npm run verify` y E2E en verde; CI < 5 min.

## 6. Diseño técnico
- `fetchMissingStreams`: `.select('id,time:streams_data->time,heartrate:streams_data->heartrate,watts:streams_data->watts,velocity_smooth:streams_data->velocity_smooth')`; helper `toPartialStreams(row)`.
- `useActivityStreams`: la clave del efecto pasa a `id:full|none` donde `full = streamsData && !isPartialStreams(streamsData)`.
- Sin cambios en `useStravaSync`, `useActivitiesData` ni en los motores.

## 7. Pruebas
- Unit `useActivityStreamsQuery`: forma de la select, objeto reconstruido y marcado parcial, claves nulas omitidas, completo en caché no se degrada.
- Unit `useActivityStreams`: parcial → llama a `fetchStreams`; completo → no.
- Integración del detalle (existente) sin cambios + un caso con parcial.
- Revisión visual (390 y 1440 px): detalle de una actividad con GPS, tras recarga.

## 8. Riesgos y notas
- Una actividad cuyo `streams_data` no tenga ninguna de las 4 claves queda como `{}` parcial (cuenta como sincronizada en el Perfil, como hoy).
- **Hallazgo fuera de alcance (seguridad):** la tabla `activities` tiene una política RLS `"Public Access"` (`ALL`, `qual: true`, rol `public`) que anula las demás: con la clave anónima pública se puede leer, editar y borrar cualquier actividad (la comprobación de sintaxis devolvió una fila ajena sin sesión). Requiere tarea aparte, urgente.
