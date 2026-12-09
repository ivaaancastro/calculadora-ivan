# Plan B8b — Sincronización con Strava robusta

Spec: `docs/branches/feat/b8b-strava/spec.md`. Lecturas previas: `AGENTS.md`, `MEMORY.md`, `docs/design/forma.md`, `supabase/functions/strava-token/README.md`.
**Nada de esto se implementa hasta que el usuario resuelva D0 y apruebe spec y plan.** Después se crea `tasks.md`.

## Rutas según D0
- **A (recomendada): reducir.** Solo PR 1 (tokens fuera del cliente) y PR 2-lite (estado y «Última sincronización» con la sincronización actual). Strava queda como fuente opcional del propietario. Sin webhooks.
- **B: completo.** PR 1 → 2 → 3 → 4 → 5 en serie.
- **C: abandonar/pivotar.** Se archiva la spec; PR 1 sigue siendo útil mientras exista la conexión actual.

## PR 1 — `feat/b8b-tokens-servidor` (seguridad, independiente de D0)
Riesgo: medio (esquema de producción). Revisión de seguridad.
1. `migrations/011_strava_connections.sql`: tabla `strava_connections` (RLS, `REVOKE ALL` a `anon`/`authenticated`, sin políticas), copia de los tokens de `profiles`, RPC `strava_status()`. Idempotente, con registro en `schema_migrations`.
2. Test `stravaRls.test.js` + ampliar `rlsPolicies.test.js` (tabla de tokens sin políticas ni privilegios; ninguna `true`).
3. `strava-token`: guarda los tokens en servidor (service role) y devuelve solo `{ connected: true }`; `strava-disconnect` (revoca en Strava y borra).
4. Cliente: `StravaCallback` sin `upsert`; `useStravaSync` lee el estado del RPC y, para sincronizar, usa una función servidor que refresca el token con bloqueo (el cliente deja de ver el access token: los `fetch` a `strava.com` pasan a una función `strava-proxy` acotada a los endpoints necesarios, o al worker de PR 3 si es ruta B).
5. `migrations/012` (contract): borrar columnas de tokens de `profiles`, **solo tras comprobar en producción** que nada las lee.
- **Usuario:** aplicar 011, desplegar funciones, `check-rls.mjs`, reconectar Strava si hace falta, aplicar 012.

## PR 2 — `feat/b8b-ui-sincronizacion` (UI, parcial en A)
Riesgo: bajo. Sistema de diseño v2, 390 y 1440 px, claro y oscuro, capturas en el PR.
1. `formatRelativeTime` en `utils/dates.js` (si no existe) con tests y textos de estado en `utils/glossary.js`/lenguaje de Forma.
2. «Sincronizar» + «Última sincronización hace X» (cabecera de Actividades y Ajustes), `rate_limited_until`, pull-to-refresh.
3. Quitar `window.confirm` y el deep sync manual; E2E en DOM con `mockApp.js`.
4. En A usa `last_sync_at` escrito por el cliente en `strava_status`/perfil; en B lo escribe el worker.

## PR 3 — `feat/b8b-webhook-worker` (solo B)
Riesgo: alto (nuevas funciones públicas y cola). Detrás de la bandera `STRAVA_SYNC_SERVER=on` en servidor hasta probarlo.
1. Migración `013`: `strava_sync_jobs`, `activities.strava_fetched_at`, índice único `(user_id, strava_id)` (comprobar duplicados antes con una consulta de solo lectura).
2. `_shared/strava.ts` (límites, 429, refresco con bloqueo), `strava-webhook` (`--no-verify-jwt`, < 2 s), `strava-worker`, `pg_cron`.
3. Tests unitarios de la ventana de límites, idempotencia y validación del evento (sin red).
- **Usuario:** secretos (`STRAVA_WEBHOOK_VERIFY_TOKEN`, `CRON_SECRET`), despliegue, `scripts/strava-subscription.mjs create`, evento de prueba.

## PR 4 — `feat/b8b-backfill-limites` (solo B)
1. Backfill acotado (90 días, 30 streams), presupuesto 50/50, streams a demanda desde el detalle.
2. Cliente: se elimina la descarga a `strava.com`; `fetchActivityStreams` pide al servidor.
3. Prueba de carga simulada: 429 en el medio, parada y reanudación.

## PR 5 — `feat/b8b-cumplimiento` (solo B, según D1/D3/D4)
Caducidad de 7 días (si D3), atribución de marca, borrado por revocación y verificación de que ningún dato de Strava llega a Gemini (RF-C4). Documentar en `README` y `MEMORY.md`.

## Verificación en cada PR
`npm run verify`; E2E en CI (< 5 min); `node scripts/check-rls.mjs` tras tocar el esquema; actualizar `CHANGELOG.md` y `MEMORY.md`; PR a `develop`, sin merge sin autorización.

## Orden y paralelismo
PR 1 primero (los demás dependen de la tabla). PR 2 puede ir en paralelo a PR 3 (archivos distintos). PR 4 y 5 en serie tras 3.

## Estimación y economía de tokens
A: 2 PR pequeños. B: 5 PR; una sesión por PR (AGENTS §8).
