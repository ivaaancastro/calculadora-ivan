# Plan B8b — Sincronización con Strava (ruta A, reducida)

Spec: `docs/branches/feat/b8b-strava/spec.md`. Lecturas previas: `AGENTS.md`, `MEMORY.md`, `docs/design/forma.md`, `supabase/functions/strava-token/README.md`.
**D0 resuelta: ruta A.** Solo PR 1 y PR 2-lite, con la sincronización actual del cliente. Sin webhooks, worker, cola ni PR 3–5 (los términos de Strava del 2026-06-01 lo desaconsejan; spec §3.3 y §4.6). `tasks.md` y código, solo tras aprobar la spec ajustada.

## PR 1 — `feat/b8b-tokens-servidor` (seguridad)
Riesgo: medio (esquema de producción). Revisión de seguridad.

**Cómo sincroniza el cliente sin ver el access token: función `strava-proxy`.**
- Edge Function con JWT verificado (gateway + `auth.getUser()`), como `strava-token`. El cliente envía `{ op, params }`; la función lee el token de `strava_connections` con el service role, lo refresca si caduca (en servidor) y llama a Strava.
- **Lista blanca de operaciones**, nada de URL libre: `activities` (`GET /athlete/activities`, solo `page`, `per_page ≤ 200`, `after`), `streams` (`GET /activities/{id}/streams` con las claves actuales fijas), `laps` (`GET /activities/{id}/laps`). `id` validado como entero. Devuelve el JSON de Strava y reenvía `X-RateLimit-*` (como cabeceras propias) y los 429 tal cual, para que el cliente siga parando al primer 429.
- Un proxy genérico queda prohibido (Policy 5.16 y seguridad); si Strava cambia términos, se borra la función.
- Refresco: `select … for update` sobre la fila para que dos pestañas no roten el refresh token a la vez; ante `invalid_grant`, `status = 'reauth_required'` (no se borra la conexión; la UI pide reconectar).
- Cliente: `useStravaSync` sustituye `getValidStravaToken` y los `fetch` a `strava.com` por `supabase.functions.invoke('strava-proxy', …)`; `refreshStravaToken` desaparece del cliente. La lógica de inserción, auto-completado de planes y streams no cambia.

**Orden expand/contract de migraciones (cada paso es un despliegue aparte):**
1. **Expand (`011_strava_connections.sql`):** crea `strava_connections` (clave `user_id`, tokens, `expires_at`, `athlete_id`, `scope`, `status`, `last_sync_at`), RLS activada, `REVOKE ALL` a `anon`/`authenticated`, sin políticas; copia los tokens de `profiles` (`INSERT … SELECT … ON CONFLICT DO NOTHING`); RPC `strava_status()` (`security definer`, `auth.uid()`, devuelve `connected`, `status`, `last_sync_at`) y `strava_mark_synced()`. Las columnas de `profiles` **no se tocan**. Idempotente y con registro en `schema_migrations`.
2. **Funciones:** desplegar `strava-token` (guarda en `strava_connections`; ya no devuelve tokens al cliente), `strava-proxy` y `strava-disconnect`. Compatibilidad: mientras esté la versión antigua del cliente, `strava-token` sigue escribiendo también en `profiles` (se quita en el paso 4).
3. **Cliente:** PR con el nuevo `useStravaSync`/`StravaCallback`, que no leen ni escriben `profiles.strava_*`. Desplegar en Vercel y comprobar con la cuenta real (sincronizar, desconectar, reconectar).
4. **Contract (`012_drop_profile_strava_tokens.sql`):** solo tras comprobar en producción (consulta de solo lectura en logs y 1 semana sin lecturas de esas columnas) y con la versión antigua del cliente ya retirada: quita la doble escritura de `strava-token` y borra `strava_access_token`, `strava_refresh_token`, `strava_expires_at` de `profiles`. Va en un PR aparte, con rollback documentado (recrear columnas vacías: reconectar).

Tests: `stravaRls.test.js` (011: RLS activada, sin políticas, `REVOKE` a `anon`/`authenticated`, sin `true`) y ampliación de `rlsPolicies.test.js`; test de la lista blanca de `strava-proxy` (entradas inválidas → 400); `useStravaSync` con el proxy simulado, incluido el 429.

**Usuario:** aplicar 011 (SQL Editor) y `node scripts/check-rls.mjs`; `supabase functions deploy strava-token strava-proxy strava-disconnect`; verificar que `VITE_STRAVA_CLIENT_SECRET` no existe en Vercel ni `.env` y rotar el secreto en el panel de Strava; reconectar si hace falta; aplicar 012 más tarde.

## PR 2-lite — `feat/b8b-ui-sincronizacion` (UI)
Riesgo: bajo. Sistema de diseño v2; 390 y 1440 px, claro y oscuro; capturas en el PR. Puede ir en paralelo a PR 1 hasta usar `strava_status()` (depende de 011).
1. `formatRelativeTime` en `utils/dates.js` (comprobar si existe) con tests; textos de estado en el lenguaje de Forma.
2. «Sincronizar» + «Última sincronización hace X» (cabecera de Actividades y Ajustes) y pull-to-refresh en móvil; `last_sync_at` vía `strava_mark_synced()` tras una sincronización correcta.
3. Estados: «Al día», «Strava pide esperar» (tras un 429, el cliente guarda `rate_limited_until` en memoria y sesión), «Hay que volver a conectar Strava».
4. Quitar el `window.confirm` del deep sync; la bandera `VITE_STRAVA_ENABLED` para ocultar Strava.
5. E2E en DOM con `mockApp.js` (botón, texto, estado de espera, pull-to-refresh); sin capturas automáticas.

## Fuera de alcance (archivado)
Webhooks, cola, worker, backfill acotado, caché de 7 días, atribución, borrado por revocación automático e IA (spec §4.2–4.4 y §4.6). Respaldo funcional: subida manual FIT/GPX.

## Verificación en cada PR
`npm run verify`; E2E en CI (< 5 min); `check-rls.mjs` tras tocar el esquema; actualizar `CHANGELOG.md` y `MEMORY.md`; PR a `develop`, sin merge sin autorización.

## Orden
011 + funciones (PR 1) → cliente (PR 1) → PR 2-lite → 012 (PR aparte, semanas después). Una sesión por PR (AGENTS §8).
