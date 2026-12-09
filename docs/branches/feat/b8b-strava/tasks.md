# Tareas B8b — Strava (ruta A)

Spec y plan aprobados (D0 = A). Una sesión por PR (AGENTS §8).

## PR 1 — `feat/b8b-tokens-servidor` (tokens fuera del cliente)
- [x] Migración `011_strava_connections.sql` (RLS activa, sin políticas ni privilegios de cliente, copia de tokens, `strava_status()` y `strava_mark_synced()`). **No aplicada**: la aplica el usuario.
- [x] Tests: `stravaRls.test.js` + ampliación de `rlsPolicies.test.js`.
- [x] `strava-token`: guarda en servidor y responde `{ connected: true }`; sin `refresh_token` desde el cliente.
- [x] `strava-proxy` con lista blanca (`_shared/stravaOps.ts`) y refresco con comparar-y-cambiar (`_shared/stravaToken.ts`); test de la lista blanca.
- [x] `strava-disconnect` (revoca, borra conexión y vacía `profiles.strava_*`).
- [x] Cliente sin tokens: `services/stravaProxy.js`, `useStravaSync`, `StravaCallback`, `ProfilePage` (borrar cuenta), `useProfileQuery` (estado por RPC).
- [x] E2E: `mockApp` con `strava-proxy`/`strava-disconnect`/`strava_status`.
- [x] `npm run verify` en local; CI verde.
- [ ] **Usuario:** aplicar 011, `supabase secrets set STRAVA_CLIENT_ID=…`, desplegar funciones, `node scripts/check-rls.mjs`, reconectar Strava (ver `supabase/functions/strava-token/README.md`).
- [ ] 012 (contract) en PR aparte, tras comprobar producción: borrar `profiles.strava_*`, y `select('*')` de `useProfileQuery` deja de traerlas.

## PR 2-lite — `feat/b8b-ui-sincronizacion`
- [x] `formatRelativeTime` (comprobar si existe) + textos de estado.
- [x] «Sincronizar» + «Última sincronización hace X» (Actividades y Ajustes) con `strava_mark_synced()`; pull-to-refresh móvil.
- [x] Estados: «Al día», «Strava pide esperar», «Hay que volver a conectar Strava».
- [x] Quitar `window.confirm` del deep sync; bandera `VITE_STRAVA_ENABLED`.
- [x] E2E en DOM (390 y 1440 px); capturas claro/oscuro en el PR.
