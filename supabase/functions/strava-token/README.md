# strava-token

Edge Function que canjea el código OAuth de Strava (`grant_type=authorization_code`) y
refresca el token (`grant_type=refresh_token`) en el servidor. El secreto de cliente vive
solo en los secretos de Supabase; el navegador ya no lo recibe (SEG-1).

## Contrato (B8b: los tokens ya no llegan al navegador)

`POST /functions/v1/strava-token` con el JWT del usuario. Solo `{ "grant_type": "authorization_code", "code": "…" }`:
canjea el código, **guarda los tokens en `strava_connections`** (service role) y responde `{ "connected": true }`.
El refresco ya no se ofrece al cliente: lo hace `strava-proxy`.

Funciones hermanas (todas con JWT, no desplegar con `--no-verify-jwt`):
- `strava-proxy`: `{ op, params }` con lista blanca (`activities`, `streams`, `laps`); añade el token en servidor,
  lo refresca con comparar-y-cambiar y devuelve 429 (`rate_limit`), 401 (`reauth_required`), 404 o 502.
- `strava-disconnect`: revoca en Strava, borra la conexión y vacía `profiles.strava_*`.

Errores, siempre JSON `{ error }`: `400`, `401`, `404`, `405`, `429` (proxy), `500` (faltan secretos), `502`/`504`.

## Pasos (los ejecuta el usuario, en este orden)

1. Aplicar `migrations/011_strava_connections.sql` en el SQL Editor y comprobar `node scripts/check-rls.mjs`.
2. Secretos (el id de cliente es público; el secreto, no: no lo pegues en chats ni commits):
   ```bash
   supabase secrets set STRAVA_CLIENT_ID=<id-público-de-la-app>
   supabase secrets set STRAVA_CLIENT_SECRET=<secreto>   # solo si hay que rotarlo
   ```
   Si lo rotas: nuevo secreto en <https://www.strava.com/settings/api>, `secrets set`, y redespliegue.
3. Desplegar las tres funciones y, **a la vez**, publicar el cliente nuevo (el antiguo no entiende `strava-token`):
   ```bash
   supabase functions deploy strava-token strava-proxy strava-disconnect
   ```
4. Probar con la cuenta real: sincronizar, desconectar y reconectar. Si Strava pide reconectar, hazlo.
5. Comprobar que `VITE_STRAVA_CLIENT_SECRET` no existe en Vercel ni en `.env`.
6. La migración 012 (borrar `profiles.strava_*`) va en otro PR, tras verificar producción.

Cortar Strava: ver `docs/branches/feat/b8b-strava/spec.md` §4.6.
