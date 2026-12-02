# Spec — Una sola consulta de bienestar (B8a · P1 y P10)

Rama: `fix/bienestar-una-consulta` · Origen: `docs/branches/docs/auditoria-datos/informe.md` (S3, S7; P1, P10).

## Problema
- `useWellnessData` pide `wellness_data` (180 días, `select('*')`) con un `useEffect` propio, sin react-query. Cada instancia de `HealthPage` (5 pestañas montadas siempre; en escritorio, dos árboles) lo repite, y otra vez cada vez que cambian `settings` o las actividades (dependencias del efecto): **4–6 descargas por arranque**, 1 al cambiar de pantalla, 2 por actividad en el deep sync.
- `AdvancedAnalytics` hace una segunda consulta a `wellness_data` (última fila con `vo2max`), también fuera de react-query.
- `select('*')` trae 13 columnas no usadas o vacías (`avg_sleeping_hr`, `body_fat`, `hrv_sdnn`, `respiration`, `soreness`, `stress`, `sleep_quality`, `synced_at`, `id`, `user_id`, `source`…).
- Con bienestar vacío, el cliente llama a Intervals.icu directamente (CORS, y manda la clave desde el navegador): 4–6 peticiones por pantalla (S7).
- El simulador y las dependencias del efecto atan la carga a las actividades.

## Requisitos
- **RF-1** Una única consulta react-query, clave `['wellness', 180]`, que lee `wellness_data` (180 días, orden ascendente por fecha). Todas las instancias de `useWellnessData`/`useWellnessInfo` comparten caché y petición en vuelo. `staleTime` 30 min (igual que actividades).
- **RF-2** Columnas explícitas: `date, hrv, sleep_secs, sleep_score, resting_hr, weight, vo2max, readiness, ctl, atl, steps, spo2`. Se omiten las vacías o sin lector. El modelo de salida mantiene las mismas claves; las omitidas (`hrvSdnn`, `bodyFat`, `respiration`, `soreness`, `stress`) salen `null`, como hoy (0 de 403 filas con valor).
  - `readiness` se conserva aunque hoy esté vacía: `useWellnessAnalytics` la usa como readiness nativo de Intervals (`todayReadiness`).
- **RF-3** La consulta no depende de `activities` ni de `settings`. El **simulador** (cuando no hay filas) se calcula en un `useMemo` a partir de las filas + `dailyTSS` + `settings`, fuera de la consulta.
- **RF-4** `AdvancedAnalytics` deja de consultar `wellness_data`; deriva el VO₂máx Garmin de la consulta compartida: última fila con `vo2max` no nulo. *Diferencia posible:* hoy mira todo el histórico; con 180 días, si el último VO₂máx tiene más de 180 días, ya no se muestra (decisión pendiente, ver abajo).
- **RF-5 (P10)** Se elimina la llamada directa a Intervals.icu desde el cliente en `useWellnessData` (prioridad 2). Sin filas → simulador, como hoy cuando CORS falla (siempre en producción). La sincronización sigue por `useIntervalsSync` (proxy en servidor).
- **RF-6** Tras una sincronización de Intervals (`syncAll`/`syncWellness`) se invalida `['wellness']`, para que la pantalla vea los datos nuevos sin recargar.
- **RF-7** Errores: tabla inexistente (`42P01`) o fallo de red → `[]` y simulador, igual que hoy; sin sesión → `[]`.
- **RF-8** Sin cambios en lo mostrado: mismas cifras y gráficas con los mismos datos.

## Fuera de alcance
`activities`/streams/polilínea, `MainTabsView.jsx` (P2/P5, otras sesiones); `fetchWellnessFromDB`/`getLatestWellness` de `useIntervalsSync` (sin consumidores; `select('*')`): se quitan si siguen sin uso (código muerto), si no se anota.

## Criterios de aceptación
1. Test unitario: dos instancias del hook montadas a la vez → **una** llamada a `wellness_data`; la consulta lleva la lista explícita de columnas (no `*`).
2. Test: cambiar `settings` o `activities` no relanza la consulta; el simulador se recalcula.
3. Test: sin filas, no se hace `fetch` a intervals.icu.
4. E2E de DOM con `mockApp` en 390 y 1440 px: al arrancar y recorrer pestañas, ≤ 1 petición a `wellness_data` (y la de VO₂máx ya no existe).
5. `npm run verify` en verde; CI < 5 min.

## Decisiones que necesito del usuario
1. **VO₂máx de `AdvancedAnalytics`**: (A, recomendada) derivarlo de las 180 días compartidas (−1 petición); (B) conservarlo como consulta propia en react-query con `staleTime` largo (mismo resultado que hoy; 1 petición más por arranque).
2. **`readiness` y `stress`**: propongo conservar `readiness` y descartar `stress` (la sincronización siempre escribe `null`).
