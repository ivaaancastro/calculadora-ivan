# Mediciones — B8a

Dos fuentes, indicadas en cada apartado: **agregado real** (SQL de solo lectura contra el proyecto de producción, 2026-11-28) y **simulada** (build de producción en local). Commit medido: `1886c87` (`develop`) para el perfil calibrado, S1, S2, S5, S6 y S7; `b4c82d9` para los perfiles pequeño, provisional y grande. Los scripts están en el scratchpad de la sesión y no se versionan. En los agregados reales KB = 1000 B; en las tablas simuladas KB = 1024 B. El informe redondea a MB y mezcla ambas (diferencia < 5 %).

## Agregados reales

Fuente: agregado real, [`consultas.sql`](consultas.sql) ejecutada por el agente con el conector de Supabase y permiso del usuario. Solo recuentos, bytes y nombres. Bytes = texto JSON de Postgres, sin comprimir.

| Dato | Valor |
|------|------:|
| Actividades (todas de una cuenta) | 533 en 4,6 años |
| …en los últimos 95 días | 68 |
| …con streams / de Strava sin streams | 532 / 1 |
| `strava_id` repetidos | 0 |
| Bienestar: filas / en 180 días | 403 / 179 |
| Entrenos planificados / perfiles | 5 / 2 |
| Filas ligeras (todas las columnas menos streams) | 557 KB |
| …de ello `map_polyline` | 295 KB (solo valores) |
| Bienestar 180 días, todas las columnas | 92 KB |
| Perfil (una fila) | 1,9 KB |
| Streams, 68 actividades recientes | 7 942 KB (117 KB de media, máx. 522) |
| Streams, 464 anteriores | 61 872 KB (133 KB de media, máx. 703) |
| Solo `time`+`heartrate`+`watts`+`velocity_smooth`, recientes / anteriores | 2 835 KB (36 %) / 21 376 KB (35 %) |
| Streams almacenados (comprimidos en disco) | 28,5 MB |
| Base de datos completa / tabla `activities` | 44,9 MB / 30,8 MB |
| Actividades con `laps: []` | 0 |

| Clave (recientes) | KB | % |
|-------------------|---:|--:|
| `latlng` | 2 781 | 35 |
| `distance` | 955 | 12 |
| `time` | 835 | 11 |
| `velocity_smooth` | 790 | 10 |
| `heartrate` | 705 | 9 |
| `altitude` | 657 | 8 |
| `watts` | 501 | 6 |
| `cadence` | 463 | 6 |
| `laps` | 248 | 3 |

Columnas sin ningún valor: en `wellness_data`, `avg_sleeping_hr`, `body_fat`, `hrv_sdnn`, `readiness`, `respiration`, `soreness` y `stress` (0 de 403; `vo2max` 64, `weight` 10, `spo2` 5). En `activities` ocupan lo que ocupa un nulo `effort_perceived`, `notes`, `tss`, `np`, `intensity_factor` y `tss_method`; `description` va vacía.

La base tiene columnas que no salen en `migrations/`: `activities.tss`, `np`, `intensity_factor`, `tss_method`; y en `profiles`, entre otras, `intervalsId`, `intervalsKey`, `fc_max`, `lthr` y `zones_mode` (el cliente las recibe con `select=*`; no se miró si tienen valor).

Índices: clave primaria en las cuatro tablas, único `(user_id, date)` en bienestar y único `user_id` en perfiles. **`activities` no tiene unicidad sobre `strava_id`.** El límite «Max rows» de la API no consta en la base: sin verificar.

## Cómo se mide

Vite en 5184 con variables falsas, `e2e/support/mockApp.js` y encima un PostgREST simulado que respeta `select`, filtros y un máximo de 1000 filas (valor por defecto de Supabase, **sin confirmar** en el proyecto). Intervals y Strava interceptados; el resto de la red externa, abortada. KB = cuerpo JSON sin comprimir; gzip = el mismo cuerpo con gzip nivel 6 (la compresión real puede diferir). Sin latencia de red.

| Perfil | Actividades | Streams | Bienestar |
|--------|------------:|---------|----------:|
| pequeño | 85 (las de los E2E) | 6 actividades de 120 puntos | 61 días |
| **calibrado** | 533, 68 en 95 días | tamaño medio real (117 y 133 KB por actividad) | 181 días |
| provisional (solo en S6 antiguo y tabla de composición) | 600 a 4/semana | 1 Hz, media 75 min | 181 días |
| grande | 1500 | como real | 181 días |

El perfil calibrado reproduce los bytes reales de streams y de la consulta ligera (medido 489 KB, 7 724 KiB de streams recientes); el contenido es sintético, así que **el gzip es orientativo**. El bienestar simulado pesa 81 KB y el real 92 KB.

## S1 · Auto-sync de Intervals — **CONFIRMADA**

Medido primero con `develop` en `f471136` y repetido en `b4c82d9` y `1886c87` (éxito y 401): mismo resultado.

**Fuente: simulada.** `e2e/support/mockApp.js` con perfil con credenciales falsas; `intervals.icu` interceptado (respuesta a 150 ms, salvo el caso lento) y toda la red externa abortada. Vite en 5184, a 1440 y 390 px, ventana de 30 s, desarrollo y build de producción. Los hooks, `main.jsx`, el store y `ErrorBoundary` son iguales en `origin/main`.

Build de producción (en desarrollo: 54 en lugar de 53; mismo resultado):

| Caso | Sincronizaciones lanzadas | `upsert` de bienestar | Escrituras en `profiles` | Lecturas de `profiles` | Pantalla de error |
|------|--------------------------:|----------------------:|-------------------------:|-----------------------:|:-----------------:|
| Control: sin credenciales | 0 | 0 | 0 | 1 | no |
| Control: ya sincronizado hoy | 0 | 0 | 0 | 1 | no |
| Éxito | 53 | 106 | 53 | 54 | **sí** |
| Éxito lento (3 s) | 53 | 106 | 53 | 54 | **sí** |
| Intervals responde 401 | 53 | 0 | 0 | 54 | **sí** |
| Falla guardar `wellness_data` (500) | 53 | 53 | 0 | 54 | **sí** |
| Falla guardar `intervals_last_synced` (500) | 53 | 106 | 53 | 54 | **sí** |

- Referencia sana: **1** sincronización. Salen ~53 y todas quedan en vuelo a la vez (2 peticiones a Intervals cada una).
- La app cae a «Vaya, algo se ha roto» con `Maximum update depth exceeded` (React #185). **Eso es lo que corta el bucle**; no hay condición de parada propia.
- Con 61 días simulados son 2 lotes por sincronización. Con 181 días reales serían 4: **unas 212 escrituras** (estimado: 53 × 4).

Tras recargar (build, 8 s más):

| Caso | Sincronizaciones nuevas | Pantalla de error |
|------|------------------------:|:-----------------:|
| Éxito | 0 | no |
| Intervals 401 | 53 | **sí** |
| Falla guardar `wellness_data` | 53 | **sí** |
| Falla guardar `intervals_last_synced` | 53 | **sí** |

Es decir: con éxito, la primera apertura del día rompe la app y al recargar funciona; si la sincronización falla de forma persistente (clave caducada, por ejemplo), la app se rompe en cada apertura.

**No verificado:** comportamiento con la API real de Intervals (límites, CORS) ni con datos reales.

### Causa
1. `useIntervalsAutoSync.js` depende de `profileQuery`, nuevo en cada render, así que el efecto corre en cada render.
2. No hay guarda «en curso» ni marca de «ya intentado».
3. El propio efecto llama a `setUploadState`; `useProfileQuery` consume el store sin selector, así que vuelve a renderizar y a ejecutar el efecto de forma síncrona.

### Propuesta para el `fix` aparte (D3)
- Guarda fuera del render (en curso + intentado hoy, también si falla).
- Quitar `profileQuery` de las dependencias (usar solo `refetch`).
- Comprobar el error del `update` de `intervals_last_synced`.
- Prueba: E2E con credenciales falsas que exija exactamente 1 sincronización en éxito y en 401, sin pantalla de error. La fixture actual tiene las credenciales a `null`, por eso el CI no lo ve.

## Matriz por pantalla (arranque en frío)

Fuente: simulada. «Tareas largas»: suma de tareas > 50 ms en la máquina de medida; varía entre pasadas, solo orientativa.

| Datos | Pantalla | Ancho | Peticiones | KB | KB gzip | Composición (n × consulta) | Tareas largas (ms) |
|---|---|--:|--:|--:|--:|---|--:|
| pequeno | `/` | 1440 | 11 | 144 | 18 | 1× perfil, 1× act. ligera, 2× planificados, 2× bienestar último, 4× bienestar 180 d, 1× streams 95 d | 85 |
| pequeno | `/stats` | 1440 | 12 | 179 | 21 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 6× bienestar 180 d, 1× streams 95 d | 0 |
| pequeno | `/calendar` | 1440 | 10 | 144 | 18 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 4× bienestar 180 d, 1× streams 95 d | 0 |
| pequeno | `/health` | 1440 | 12 | 179 | 21 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 6× bienestar 180 d, 1× streams 95 d | 0 |
| pequeno | `/history` | 1440 | 10 | 144 | 18 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 4× bienestar 180 d, 1× streams 95 d | 0 |
| pequeno | `/activity (reciente)` | 1440 | 6 | 81 | 15 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 1 act., 1× streams 95 d | 67 |
| pequeno | `/activity (antigua)` | 1440 | 6 | 74 | 13 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 1 act., 1× streams 95 d | 0 |
| pequeno | `/profile` | 1440 | 5 | 74 | 13 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d | 0 |
| pequeno | `/` | 390 | 11 | 144 | 18 | 1× perfil, 1× act. ligera, 2× planificados, 2× bienestar último, 4× bienestar 180 d, 1× streams 95 d | 77 |
| pequeno | `/stats` | 390 | 12 | 179 | 21 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 6× bienestar 180 d, 1× streams 95 d | 187 |
| pequeno | `/calendar` | 390 | 10 | 144 | 18 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 4× bienestar 180 d, 1× streams 95 d | 79 |
| pequeno | `/health` | 390 | 12 | 179 | 21 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 6× bienestar 180 d, 1× streams 95 d | 86 |
| pequeno | `/history` | 390 | 10 | 144 | 18 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 4× bienestar 180 d, 1× streams 95 d | 2200 |
| pequeno | `/activity (reciente)` | 390 | 6 | 81 | 15 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 1 act., 1× streams 95 d | 63 |
| pequeno | `/activity (antigua)` | 390 | 6 | 74 | 13 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 1 act., 1× streams 95 d | 0 |
| pequeno | `/profile` | 390 | 5 | 74 | 13 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d | 0 |
| calibrado | `/` | 1440 | 11 | 8 538 | 2 588 | 1× perfil, 1× act. ligera, 2× planificados, 2× bienestar último, 4× bienestar 180 d, 1× streams 95 d | 1355 |
| calibrado | `/stats` | 1440 | 12 | 8 700 | 2 596 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 6× bienestar 180 d, 1× streams 95 d | 1780 |
| calibrado | `/calendar` | 1440 | 10 | 8 538 | 2 588 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 4× bienestar 180 d, 1× streams 95 d | 1156 |
| calibrado | `/health` | 1440 | 12 | 8 700 | 2 596 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 6× bienestar 180 d, 1× streams 95 d | 1110 |
| calibrado | `/history` | 1440 | 10 | 8 538 | 2 588 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 4× bienestar 180 d, 1× streams 95 d | 1130 |
| calibrado | `/activity (reciente)` | 1440 | 6 | 8 328 | 2 608 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 1 act., 1× streams 95 d | 95 |
| calibrado | `/activity (antigua)` | 1440 | 6 | 8 344 | 2 613 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 1 act., 1× streams 95 d | 82 |
| calibrado | `/profile` | 1440 | 5 | 8 214 | 2 574 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d | 0 |
| calibrado | `/` | 390 | 11 | 8 538 | 2 588 | 1× perfil, 1× act. ligera, 2× planificados, 2× bienestar último, 4× bienestar 180 d, 1× streams 95 d | 1286 |
| calibrado | `/stats` | 390 | 12 | 8 700 | 2 596 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 6× bienestar 180 d, 1× streams 95 d | 1542 |
| calibrado | `/calendar` | 390 | 10 | 8 538 | 2 588 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 4× bienestar 180 d, 1× streams 95 d | 1105 |
| calibrado | `/health` | 390 | 12 | 8 700 | 2 596 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 6× bienestar 180 d, 1× streams 95 d | 1128 |
| calibrado | `/history` | 390 | 10 | 8 538 | 2 588 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d, 1× bienestar último, 4× bienestar 180 d | 1816 |
| calibrado | `/activity (reciente)` | 390 | 6 | 8 328 | 2 608 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 1 act., 1× streams 95 d | 85 |
| calibrado | `/activity (antigua)` | 390 | 6 | 8 344 | 2 613 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 1 act., 1× streams 95 d | 75 |
| calibrado | `/profile` | 390 | 5 | 8 214 | 2 574 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d | 0 |
| grande | `/` | 1440 | 9 | 14 343 | 4 301 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d, 2× bienestar último, 2× bienestar 180 d | 193 |
| grande | `/stats` | 1440 | 9 | 14 424 | 4 305 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d, 1× bienestar último, 3× bienestar 180 d | 171 |
| grande | `/calendar` | 1440 | 8 | 14 343 | 4 301 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 2× bienestar 180 d, 1× streams 95 d | 164 |
| grande | `/health` | 1440 | 9 | 14 424 | 4 305 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 3× bienestar 180 d, 1× streams 95 d | 149 |
| grande | `/history` | 1440 | 8 | 14 343 | 4 301 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d, 1× bienestar último, 2× bienestar 180 d | 169 |
| grande | `/activity (reciente)` | 1440 | 5 | 14 181 | 4 294 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d | 0 |
| grande | `/activity (antigua)` | 1440 | 6 | 14 376 | 4 351 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 1 act., 1× streams 95 d | 58 |
| grande | `/profile` | 1440 | 5 | 14 181 | 4 294 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d | 0 |
| grande | `/` | 390 | 9 | 14 343 | 4 301 | 1× perfil, 1× act. ligera, 2× planificados, 2× bienestar último, 2× bienestar 180 d, 1× streams 95 d | 81 |
| grande | `/stats` | 390 | 9 | 14 424 | 4 305 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 3× bienestar 180 d, 1× streams 95 d | 82 |
| grande | `/calendar` | 390 | 8 | 14 343 | 4 301 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 2× bienestar 180 d, 1× streams 95 d | 171 |
| grande | `/health` | 390 | 9 | 14 424 | 4 305 | 1× perfil, 1× act. ligera, 2× planificados, 1× bienestar último, 3× bienestar 180 d, 1× streams 95 d | 86 |
| grande | `/history` | 390 | 8 | 14 343 | 4 301 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d, 1× bienestar último, 2× bienestar 180 d | 577 |
| grande | `/activity (reciente)` | 390 | 5 | 14 181 | 4 294 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d | 0 |
| grande | `/activity (antigua)` | 390 | 6 | 14 376 | 4 351 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 1 act., 1× streams 95 d | 54 |
| grande | `/profile` | 390 | 5 | 14 181 | 4 294 | 1× perfil, 1× act. ligera, 2× planificados, 1× streams 95 d | 0 |

En `grande`, el corte deja 1000 de 1500 filas. En el simulador se quedan las más antiguas, así que faltan las recientes (por eso hay menos peticiones y la actividad reciente no se abre). Sin `order`, el servidor real no garantiza cuáles faltarían.

`/` a 1440 px, perfil calibrado:

| Consulta | Filas | KB | KB gzip |
|----------|------:|---:|--------:|
| `activities` streams 95 días | 68 | 7 724 | 2 376 |
| `activities` ligera | 533 | 489 | 197 |
| `wellness_data *` (4 veces) | 181 | 324 | 14 |
| `planned_workouts *` (2), `profiles *`, bienestar último (2) | — | ~2 | ~1 |

Al cargar `/` se descargan además los trozos de `CalendarPage`, `FitnessStatsPage` y `HealthPage`.

## Composición de las respuestas (perfil provisional; las proporciones reales están arriba)

| Respuesta | KB | KB gzip |
|-----------|---:|--------:|
| Streams 95 días, completo | 13 165 | 3 871 |
| Solo `time`+`heartrate`+`watts`+`velocity_smooth` | 3 946 | 1 279 |
| Clave `latlng` | 5 164 | 1 322 |
| Clave `distance` | 1 745 | 690 |
| Clave `altitude` | 1 382 | 278 |
| Clave `time` | 1 131 | 187 |
| Claves `heartrate` / `watts` (cada una) | 953 | 170 / 265 |
| Clave `velocity_smooth` | 905 | 211 |
| Clave `cadence` | 716 | 149 |
| Clave `laps` | 209 | 2 |
| Actividades ligera | 608 | 255 |
| …sin `map_polyline` | 223 | 13 |
| …sin `map_polyline` ni columnas sin uso | 138 | 11 |
| Bienestar 181 días, `*` | 81 | 3,6 |
| Bienestar, solo columnas usadas | 34 | 2,1 |

## Flujos (perfil calibrado)

### Cambiar de pestaña (1440 px, tras el arranque)
`/stats`, `/health` y volver a `/`: 1 petición de bienestar cada vez. `/calendar` y `/history`: 0. Recargar repite el arranque completo (12 peticiones): no hay caché persistente.

### S2 · Rango «Todo», alta manual y vuelta

| Paso | Telemetría | Descarga |
|------|-----------|----------|
| Arranque | 68/533 | 7 724 KB de streams |
| Rango «Todo» | 533/533 | 60 295 KB (465 actividades) y 3 de bienestar |
| Alta manual | — | 8 909 KB en 10 peticiones: otra vez 7 726 KB de streams |
| Volver a Potencia | **68/534** | — |
| Pedir «Todo» otra vez | **68/534** | no pide streams |

7 de las 10 peticiones del alta son de bienestar (6 de 180 días).

### S5 · Sync de Strava con 20 actividades pendientes

| Caso | Peticiones a Strava | Emitidas tras el primer 429 | Actividades guardadas | …con `laps: []` | Peticiones a Supabase asociadas |
|------|--:|--:|--:|--:|---|
| 429 desde la 6.ª petición | 41 | **35** | 2 | 0 | 21 `profiles` (tokens), 20 comprobaciones, 4 bienestar |
| 429 solo en `/laps` | 41 | 38 | 20 | **20** | 21 `profiles`, 20 comprobaciones, 40 bienestar |
| 429 en el listado | 1 | 0 | 0 | 0 | para con error genérico |

Cada actividad guardada provoca 2 recargas de bienestar de 180 días. Las guardadas con `laps: []` no se vuelven a pedir, porque ya tienen `streams_data`.

### S6 · Qué se monta

| Ancho | Ruta | Nodos en el árbol móvil | Nodos en el árbol de escritorio | Árbol visible |
|--:|------|--:|--:|--|
| 1440 | `/` | 21 770 | 273 | escritorio |
| 1440 | `/history` | 21 770 | 482 | escritorio |
| 390 | `/` | 2 083 | 144 | móvil |
| 390 | `/history` | 2 083 | 20 226 | móvil |

El panel de historial (≈ 20 000 nodos) existe siempre en uno de los dos árboles, esté o no visible.

### S7 · `wellness_data` vacía con Intervals configurado y ya sincronizado hoy

| Pantalla | Peticiones del cliente a Intervals | KB |
|----------|--:|--:|
| `/` | 4 | 66 |
| `/stats` | 6 | 100 |
| `/health` | 6 | 100 |

## Uso por columna y clave (lectura de código)

### `activities`
| Columna | Quién la lee |
|---------|--------------|
| `id`, `date`, `type`, `duration`, `distance`, `hr_avg`, `name` | cálculos, listas y detalle |
| `watts_avg` | `tssEngine`, `useFitnessAnalytics` |
| `speed_avg` | `detailUtils`, `fitnessStatsEngine`, `useFitnessAnalytics` |
| `elevation_gain` | `usePMCMetrics`, detalle |
| `calories` | `HistoryList`, `activityMetricsBySport` |
| `strava_id` | `useStravaSync`, detalle, borrado |
| `map_polyline` | **solo detalle** (`ActivityDetailPage`, `MapTab`) |
| `streams_data` | ver tabla siguiente |
| `tss`, `np`, `intensity_factor`, `tss_method` | existen en la base, vacías; el cliente no las pide y calcula esos valores |
| `created_at`, `effort_perceived`, `notes`, `user_id` | sin lector encontrado (`user_id` solo se usa como filtro) |
| `description` | se escribe desde Strava; no se encontró lector para actividades hechas (las lecturas son de entrenos planificados). Confirmar antes de quitarla |

### `streams_data`
| Clave | Cálculos globales (todas las actividades) | Solo detalle |
|-------|-------------------------------------------|--------------|
| `time`, `heartrate`, `watts` | `tssEngine`, `fitnessStatsEngine`, `useFitnessAnalytics`; FC además en `ProfilePage` (detección de umbral) | sí también |
| `velocity_smooth` | `fitnessStatsEngine`, `useFitnessAnalytics` | sí también |
| `latlng`, `altitude`, `distance`, `cadence`, `laps` | — | `useActivityMetrics`, `ActivityCharts`, mapa |

### `wellness_data`
| Columnas | Estado |
|----------|--------|
| `date`, `hrv`, `sleep_secs`, `sleep_score`, `resting_hr`, `weight`, `vo2max`, `readiness`, `steps`, `spo2`, `stress` | usadas |
| `ctl`, `atl` | se copian en `useWellnessData`; lector final sin confirmar |
| `hrv_sdnn`, `body_fat`, `soreness`, `respiration` | llegan a `useWellnessAnalytics` (`latest…`) y **ningún componente las muestra** |
| `avg_sleeping_hr`, `sleep_quality`, `synced_at` | solo se escriben |
| `id`, `user_id`, `source` | sin lector (`useWellnessData` fija el origen a mano) |

### `profiles` y `planned_workouts`
`profiles` se pide con `*`, incluidos `strava_access_token`, `strava_refresh_token` e `intervals_api_key`. El cliente usa hoy los tres. Son 1 fila y menos de 1 KB: el motivo para recortar es de seguridad, no de peso. `planned_workouts` son pocas filas; no merece recorte de columnas.

## Consultas y caché (lectura de código)

| Dato | Dónde | Caché | Observación |
|------|-------|-------|-------------|
| `['profile']` | `useProfileQuery` | `staleTime` infinito | |
| `['activities']` | `useActivitiesQuery` | 30 min | sin `order` ni `range`; los streams se inyectan fuera de la consulta y un refetch los borra |
| `['plannedWorkouts', ajustes]` | `usePlannedWorkoutsQuery` | 5 min | la clave cambia al llegar el perfil: 2 descargas |
| bienestar 180 d | `useWellnessData` (`useEffect`) | ninguna | una por instancia y cada vez que cambian `settings` o las actividades |
| bienestar último | `AdvancedAnalytics` (`useEffect`) | ninguna | una por instancia |
| streams de una actividad | `useStravaSync.fetchActivityStreams` | en `['activities']` | |
| PWA | `vite.config.js` | solo recursos estáticos | sin caché de datos; la caché de react-query vive en memoria |
