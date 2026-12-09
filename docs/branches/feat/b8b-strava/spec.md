# Spec B8b — Sincronización con Strava robusta

## 1. Identificación
- **ID:** `spec-b8b-strava`
- **Título:** Sincronización con Strava robusta (webhooks, servidor, límites)
- **Autor:** agente (sesión B8b, solo fase de especificación)
- **Fecha:** 2026-12-09
- **Estado:** pendiente de aprobación de la versión ajustada. **D0 resuelta (2026-12-09): ruta A, reducir.** Alcance vigente: RF-S1–S3 y RF-U1–U5 (versión «lite»). RF-W/L/C quedan fuera de alcance (§4.6).

## 2. Objetivo
Que la sincronización con Strava no dependa de que el navegador esté abierto, no rompa los límites de la API y no deje tokens al alcance del cliente; y, antes de eso, decidir si los términos vigentes de Strava (acuerdo del 2026-06-01) permiten un uso como el de Forma.

## 3. Contexto y justificación

### 3.1 Estado actual (leído en el código, 2026-12-09)
- **El secreto ya no está en el cliente.** `StravaCallback.jsx` y `useStravaSync.js` usan `src/services/stravaToken.js`, que llama a la Edge Function `strava-token` (canje y refresco con `STRAVA_CLIENT_SECRET` en secretos de Supabase). La premisa «`VITE_STRAVA_CLIENT_SECRET` en el cliente» está superada (Capa 6, SEG-1). Queda comprobar que la variable no existe en Vercel ni en `.env` (paso del usuario, ya descrito en el README de la función).
- **Los tokens sí siguen al alcance del navegador.** `profiles.strava_access_token` y `strava_refresh_token` se leen y escriben desde el cliente con la sesión del usuario (política «Dueño ve/edita su perfil»). Cualquier XSS, extensión o error de `select('*')` los expone. Con RLS cerrada (009) ya no los ve otro usuario, pero siguen en el cliente.
- **Toda la sincronización es cliente-side** (`useStravaSync.js`): resúmenes paginados (`per_page=200`), luego streams y laps **uno a uno** (2 peticiones por actividad) con `setTimeout(100)`. Un backfill de 533 actividades son ~1 070 peticiones: supera el límite de 15 min y el diario.
- **Robustez débil:** solo el 429 de `/streams` se trata (aviso y parada); el 429 de la lista de actividades lanza «Error conectando con Strava». El mensaje dice «100 peticiones / 15 min», cifra desfasada (§3.2). No hay cola ni reintento posterior: lo pendiente se recoge en la siguiente sincronización porque se buscan actividades sin `streams_data`.
- **Idempotencia solo en el cliente:** `existingIds` sale de la lista local y no hay índice único en BD (informe B8a, «Añadir unicidad `(user_id, strava_id)`»: 0 repetidos hoy). Si la lista llega cortada, se duplican filas. Dos pestañas sincronizando a la vez también duplicarían.
- **Sin «última sincronización» de Strava.** Solo existe `intervals_last_synced`. La UI de sincronizar es el `onSync` de `Navbar` (visible si `isStravaConnected`) y el banner `UploadStatusBanner`.
- **El refresco del token ya es servidor, pero lo orquesta el cliente**; dos pestañas pueden refrescar a la vez (el refresh token de Strava rota: el segundo falla y `disconnectStrava()` desconecta al usuario sin motivo).
- **RLS vigente (009/010):** `activities` y `profiles` solo accesibles por su dueño (`auth.uid() = user_id`); `anon` sin privilegios; `schema_migrations` cerrada. `rlsPolicies.test.js` impide políticas `true`.

### 3.2 Strava: límites y términos (fuentes oficiales, leídas 2026-12-09)
**Límites (developers.strava.com/docs/rate-limits y /getting-started):**
- Por aplicación, no por usuario. Por defecto: **general 200 / 15 min y 2 000 / día**; **«no-upload» (todo lo que no sea subir actividades) 100 / 15 min y 1 000 / día**. Ventana de 15 min en minutos 0/15/30/45; diario a medianoche UTC. Superarlo → `429`. Cabeceras `X-RateLimit-Limit/Usage` (15 min, diario) y `X-ReadRateLimit-*`. No se documenta `Retry-After`.
- **Toda app nueva nace en «single player»: capacidad de 1 atleta** (solo la cuenta del desarrollador; requiere suscripción de Strava). Desde el panel se sube a **10 atletas**, con 400/15 min y 4 000/día. Más de 10 atletas exige **revisión de Strava** (formulario Developer Program, capturas de todos los lugares donde se muestran datos, guías de marca); «el aumento no está garantizado» y solo se concede a apps «cerca de su capacidad». Strava indica explícitamente usar webhooks en vez de sondeo y limitar el ritmo del backfill.
- Tokens de acceso: caducan cada 6 h; el refresh token puede rotar.

**Webhooks (developers.strava.com/docs/webhooks):**
- **Una sola suscripción por app**, que recibe los eventos de todos los atletas autorizados. Se crea con `POST /api/v3/push_subscriptions` (`client_id`, `client_secret`, `callback_url` ≤ 255 caracteres, `verify_token`). Strava valida con un `GET` (`hub.mode=subscribe`, `hub.challenge`, `hub.verify_token`): hay que responder **200, JSON `{"hub.challenge": "<valor>"}` en < 2 s**.
- Eventos `POST`: `object_type` (`activity`|`athlete`), `aspect_type` (`create`|`update`|`delete`), `object_id`, `owner_id`, `subscription_id`, `event_time`, `updates` (`title`, `type`, `private`; en revocación `authorized:"false"`). **Sin firma HMAC** y sin los datos de la actividad: el evento es solo un aviso y hay que pedir la actividad a la API. Debe responderse 200 en **< 2 s**; si no, hasta 3 intentos. Se recomienda procesar de forma asíncrona.
- Sin `activity:read_all`, pasar una actividad a «Solo tú» llega como `delete` y volver a visible como `create`.

**Términos (Strava API Agreement y API Policy, «Effective Date: June 1, 2026»; nota de soporte del 2026-09-18):**
- **Permitido:** mostrar al usuario **sus propios** datos en la app (Agreement 2.3(i)); prohibido mostrarlos a cualquier otro usuario (2.3(ii)).
- **Caché:** Policy 6.2: no retener datos de Strava en caché **más de 7 días**; la caché debe ser transitoria. 6.3: reflejar borrados del usuario en 48 h. 6.4: retener solo el tiempo necesario. 7.4: tras la revocación, borrar **todos** los datos de Strava y derivados del usuario en 30 días.
- **Análisis e IA:** Policy 5.4 prohíbe procesar datos de Strava «para analíticas, análisis, información de clientes o mejora de productos», incluso agregados o anonimizados; 5.3 prohíbe cualquier uso en aplicaciones de IA (incluye meterlos en la ventana de contexto: afecta a las funciones con Gemini si reciben datos de Strava). 5.5 prohíbe índices persistentes.
- **Niveles (Policy 3.3):** Standard = hasta 10 usuarios registrados (o hasta 9 999 según la lectura de la cláusula, ambigua); Extended, caso a caso. Un token por app (Agreement 1.1). 5.16 prohíbe proxies/intermediarios que expongan la API.
- **No verificado por mí:** guías de marca («Powered by Strava», «View on Strava»), si la cláusula 5.4 se aplica a métricas personales calculadas para el propio atleta (CTL/ATL/TSS), y la lectura jurídica final. No es asesoramiento legal.

### 3.3 Conclusión sobre los términos (para la decisión D0)
Forma **guarda el historial completo y calcula carga, forma, potencia, etc.** sobre datos de Strava. Tres puntos chocan con el texto vigente:
1. **Caché de 7 días (6.2)** frente a la persistencia permanente de `activities` y `streams_data` (533 actividades, 90 % streams). Con Strava como fuente única habría que caducar y re-descargar, lo que choca con los límites (§3.2) y con el modelo del producto.
2. **Análisis (5.4)** sobre datos de Strava: el cálculo de CTL/ATL/TSB, picos, zonas, etc. es «análisis». Es plausible que aplicado a los datos propios del atleta y mostrado solo a él sea lo que Strava quiere permitir, pero **el texto no lo dice** y es la fuente de riesgo mayor.
3. **Capacidad:** 1 atleta (10 con el aumento automático), sin garantía de revisión. Forma no podría abrirse a más usuarios con Strava como fuente.

Los datos que el usuario sube por sí mismo (archivos FIT/GPX) o trae de otra fuente (Intervals.icu, Garmin) no están bajo estas cláusulas de Strava.

## 4. Requisitos funcionales
**Ruta A (vigente):** se implementan §4.1 (RF-S1–S3) y §4.5 (RF-U1–U5, adaptados: ver nota en §4.5). Las secciones §4.2, §4.3 y §4.4 están **fuera de alcance** (§4.6) y se conservan solo como referencia.

### 4.1 Mínimo independiente de la decisión (seguridad)
- [ ] **RF-S1.** Tokens de Strava fuera del cliente: tabla nueva `strava_connections` (clave `user_id`, `access_token`, `refresh_token`, `expires_at`, `athlete_id`, `scope`, `connected_at`, `last_sync_at`, `last_sync_status`, `rate_limited_until`), con RLS activa y **sin ninguna política ni privilegio para `anon`/`authenticated`** (solo `service_role`). El cliente nunca lee tokens: pregunta el estado a una vista/RPC `strava_status()` (`connected`, `last_sync_at`, `rate_limited_until`, `pending`) con `security definer` y `auth.uid()`.
- [ ] **RF-S2.** Canje del código OAuth en servidor: la función guarda los tokens directamente (el cliente deja de recibirlos y de hacer `upsert` en `profiles`). Migración de datos: copiar los tokens existentes de `profiles` a `strava_connections` y borrar las columnas `strava_access_token`, `strava_refresh_token`, `strava_expires_at` de `profiles` **en una migración posterior** (expand/contract).
- [ ] **RF-S3.** Desconexión en servidor: revoca en Strava (`POST /oauth/deauthorize`), borra la fila y los datos derivados según RF-C3.

### 4.2 Sincronización en servidor — FUERA DE ALCANCE (D0 = A)
- [ ] **RF-W1.** Edge Function `strava-webhook` (sin JWT: `verify_jwt = false`, porque Strava no lo envía): `GET` valida `hub.verify_token` contra `STRAVA_WEBHOOK_VERIFY_TOKEN` y responde `{"hub.challenge"}` en < 2 s; `POST` comprueba `subscription_id` contra `STRAVA_SUBSCRIPTION_ID`, comprueba que `owner_id` existe en `strava_connections`, **encola** el evento y responde 200 sin hacer nada más (< 2 s). No se confía en el cuerpo: es un aviso.
- [ ] **RF-W2.** Cola `strava_sync_jobs` (`id`, `user_id`, `strava_activity_id`, `kind` = `activity|streams|backfill`, `status`, `attempts`, `run_after`, `last_error`; única por `(user_id, strava_activity_id, kind)`), también con RLS y solo `service_role`. Un procesador (`strava-worker`, invocado por `pg_cron`/`pg_net` cada 5 min y tras cada evento) toma trabajos, respeta `rate_limited_until` y descarga actividad, streams y laps en servidor, guardando en `activities` con `upsert` por `(user_id, strava_id)`.
- [ ] **RF-W3.** Eventos: `create` → encolar; `update` → actualizar título/tipo; `delete` → borrar la actividad; `athlete` con `authorized:"false"` → borrar conexión y datos (RF-C3).
- [ ] **RF-W4.** Una sola suscripción por app: se crea, consulta y borra con un script de un solo uso (`scripts/strava-subscription.mjs`) que ejecuta el usuario (necesita el secreto).

### 4.3 Límites y robustez — FUERA DE ALCANCE (D0 = A; solo se aplica lo mínimo de RF-S1/proxy)
- [ ] **RF-L1.** El servidor lee `X-RateLimit-Usage` en cada respuesta y se detiene si el uso de 15 min ≥ 80 % del límite (o ante el primer 429): `rate_limited_until` = siguiente minuto 0/15/30/45 (o medianoche UTC si es el diario). Los trabajos pendientes quedan en cola y se reintentan después. Nunca se sigue tras un 429.
- [ ] **RF-L2.** Presupuesto: reservar al menos el 50 % de cada ventana para eventos nuevos; el backfill usa el resto.
- [ ] **RF-L3.** Backfill inicial acotado: por defecto últimos **90 días** de resúmenes (1 petición por 200 actividades) y streams solo de las últimas 30 actividades; el resto bajo demanda al abrir el detalle (una petición). Sin pedir streams de todo el historial.
- [ ] **RF-L4.** Idempotencia: índice único `(user_id, strava_id)` en `activities` (antes, comprobar duplicados existentes) y `upsert` en todos los escritores.
- [ ] **RF-L5.** Refresco de token en servidor con bloqueo (`select … for update` sobre la fila de `strava_connections`) para que dos procesos no rotén el refresh token a la vez; si Strava responde `invalid_grant`, marcar `status = 'reauth_required'` en vez de borrar al usuario.
- [ ] **RF-L6.** Auto-completado de entrenos planificados al crear una actividad: se mantiene el mismo criterio de `useStravaSync` (misma fecha, misma categoría, duración 0,5–1,5×), pero ejecutado por el cliente al detectar actividades nuevas (el servidor no toca `planned_workouts`).

### 4.4 Cumplimiento — FUERA DE ALCANCE (D0 = A)
- [ ] **RF-C1.** Caché de Strava ≤ 7 días: el servidor pone `strava_fetched_at` en cada fila de origen Strava y un trabajo diario **re-descarga o borra** lo que supere 7 días; consecuencia de producto a decidir (D3).
- [ ] **RF-C2.** Atribución según guías de marca (por verificar en <https://developers.strava.com/guidelines/>): «Powered by Strava» y enlace «Ver en Strava» en el detalle.
- [ ] **RF-C3.** Borrado: revocación → borrar en 30 días como máximo (se hará de inmediato) todas las actividades con `strava_id`, sus streams y la conexión; un borrado del usuario en Strava (evento `delete`) se refleja al instante.
- [ ] **RF-C4.** Ningún dato de Strava se envía a Gemini ni a ningún servicio de IA (hoy habría que comprobar `src/services/ai*`).

### 4.5 Interfaz (sistema de diseño v2, `docs/design/forma.md`)
*Ruta A:* la sincronización sigue siendo la actual (disparada por el cliente al pulsar o al arrastrar); `last_sync_at` lo escribe el cliente vía una RPC `strava_mark_synced()` (RLS: solo la fila propia). RF-U5 se reduce a retirar el `window.confirm` y mostrar estados; no hay llegada automática de actividades.
- [ ] **RF-U1.** Botón «Sincronizar» en la cabecera de Actividades (y el actual del `Navbar`), con estado de carga y desactivado mientras `rate_limited_until` > ahora (texto «Strava pide esperar; vuelve a las 18:15»).
- [ ] **RF-U2.** Texto **«Última sincronización hace 12 min»** (`formatRelativeTime` en `utils/dates.js`, reutilizando lo que exista) junto al botón y en Ajustes; «Nunca sincronizado» si no hay. Cifras con `tabular-nums`; sin repetir el dato en otro lugar (un dato, un sitio).
- [ ] **RF-U3.** Pull-to-refresh en móvil sobre la lista de Actividades (gesto con umbral, `touch-pan-y`, alternativa visible: el botón); dispara la misma acción.
- [ ] **RF-U4.** Estados con el lenguaje de Forma (sin jerga: «sincronizar», «pendiente», no «job»/«webhook»): «Al día», «3 actividades pendientes de descargar», «Strava pide esperar», «Hay que volver a conectar Strava».
- [ ] **RF-U5.** Retirar las barras y mensajes de progreso por página y el `window.confirm` del deep sync; las actividades nuevas llegan solas al cliente (consulta incremental de `['activities']` al abrir y al recuperar el foco).

### 4.6 Fuera de alcance y cómo se corta Strava
- **Fuera de alcance (decisión D0 = A, 2026-12-09):** RF-W1–W4 (webhooks, cola, worker), RF-L1–L6 (límites en servidor, backfill acotado, unicidad, refresco con bloqueo), RF-C1–C4 (caché de 7 días, atribución, borrado por revocación, IA). Motivo: los términos del 2026-06-01 (§3.3) hacen arriesgado construir más sobre Strava. Se reabrirán solo si el usuario lo decide.
- **Strava es una fuente opcional del propietario.** El respaldo es la **subida manual de FIT/GPX**, que no depende de Strava.
- **Cómo se corta Strava si cambian los términos o la API:** (1) una bandera `VITE_STRAVA_ENABLED` (por defecto `true`) oculta «Conectar» y «Sincronizar» sin tocar datos; (2) `strava-disconnect` (RF-S3) revoca en Strava y borra `strava_connections`; (3) un script SQL documentado borra las actividades con `strava_id` si hiciera falta cumplir un plazo de borrado; (4) se retira la función `strava-proxy` y los secretos de Strava (`supabase secrets unset`), con lo que ningún token puede usarse. Los pasos 2–4 los ejecuta el usuario.
- **Riesgo asumido:** los datos ya guardados siguen sin caducar a 7 días (§3.3, punto 1). Queda documentado y es decisión del usuario.

## 5. Criterios de aceptación
- [ ] El bundle no contiene `client_secret` ni tokens; `strava_connections` no es legible ni escribible con la clave anónima ni con una sesión de usuario (test de RLS).
- [ ] Crear una actividad en Strava la hace aparecer en Forma en < 2 min sin abrir la app (probado con la cuenta del usuario).
- [ ] 100 eventos seguidos o un backfill grande no superan el 80 % de la ventana y, ante 429, no se hace ninguna petición más hasta `rate_limited_until`.
- [ ] Reenviar el mismo evento 3 veces no duplica filas.
- [ ] Revocar la app en Strava borra las actividades y la conexión.
- [ ] `npm run verify` verde; CI < 5 min; capturas a 390 y 1440 px, claro y oscuro, en los PR de UI.

## 6. Diseño técnico
- **Base de datos:** `migrations/011_strava_connections.sql` (tablas `strava_connections`, `strava_sync_jobs`, `activities.strava_fetched_at`, índice único `(user_id, strava_id)`, RPC `strava_status()`); `012_drop_profile_strava_tokens.sql` (contract, después de migrar). RLS desde el primer día: `ENABLE ROW LEVEL SECURITY`, `REVOKE ALL … FROM anon, authenticated`, sin políticas, salvo el `GRANT EXECUTE` de `strava_status()` a `authenticated`.
- **Edge Functions (`supabase/functions/`):** `strava-token` (amplía: guarda tokens en servidor), `strava-webhook` (`verify_jwt=false`, validación propia), `strava-worker` (cola, límites, descarga; autenticada con `CRON_SECRET`), `strava-disconnect`. Código compartido en `_shared/strava.ts` (cliente HTTP con control de límites, refresco con bloqueo).
- **Secretos (solo variables de entorno de las Edge Functions, nunca `VITE_*`):** `STRAVA_CLIENT_SECRET`, `STRAVA_WEBHOOK_VERIFY_TOKEN`, `STRAVA_SUBSCRIPTION_ID`, `CRON_SECRET`. `SUPABASE_SERVICE_ROLE_KEY` lo inyecta Supabase en la función. Rotación: Strava → panel de API (nuevo secreto) → `supabase secrets set` → redeploy; el `verify_token` se rota borrando y recreando la suscripción con el script.
- **Cliente:** `useStravaSync.js` se reduce a: disparar `strava-worker` (acción «sincronizar ahora»), leer `strava_status()` y refrescar `['activities']`/`['activity-streams']`; se eliminan la descarga directa a `strava.com`, `getValidStravaToken` y `handleDeepSync`. `StravaCallback.jsx` solo envía el `code` a la función. `Navbar`, cabecera de Actividades y Ajustes muestran estado.
- **Rutas:** sin cambios.
- **Utilidades:** `formatRelativeTime` (comprobar si existe en `utils/dates.js` antes de crear).

## 7. Pruebas
- **Unitarias:** `src/__tests__/unit/stravaRls.test.js` (migración 011: RLS activada, sin políticas para las tablas de tokens/cola, `REVOKE` a `anon`/`authenticated`, sin `true`; ampliar `rlsPolicies.test.js`); lógica pura de la ventana de límites y de la cola (`_shared/strava.ts` testeable con Vitest/Deno); `stravaStatusText` (textos de estado).
- **Integración:** `useStravaSync` con estados de `strava_status()` simulados.
- **E2E (DOM, 390 y 1440 px):** botón «Sincronizar», texto de última sincronización, estado «esperar», pull-to-refresh (`e2e/support/mockApp.js`). Sin capturas automáticas.
- **Manual (usuario):** suscripción real, evento real de actividad, revocación.
- **Carril de verificación:** `fast` (`npm run verify`) + E2E en CI.

## 8. Riesgos
| Riesgo | Efecto | Mitigación |
|---|---|---|
| Términos (§3.3): caché 7 días y 5.4 «análisis» | Incumplimiento; Strava puede retirar el acceso | **D0** antes de escribir código |
| Capacidad 1–10 atletas | No se puede abrir a otros usuarios | Aceptar Strava solo como fuente del propietario, o pivotar |
| Strava no garantiza revisión ni aumento | Sin escala | Idem |
| Webhook sin firma | Eventos falsos | Validar `subscription_id` y `owner_id` conocidos, tratar el evento solo como aviso |
| Límite de 2 s en el webhook | Reintentos y pérdida | Responder tras encolar, sin llamar a Strava |
| Refresh token rotado a la vez | Desconexión espuria | Bloqueo `for update` y `reauth_required` |
| Migración de tokens | Desconexión de la cuenta del usuario | Expand/contract; si falla, reconectar |
| Producción con Supabase real | Cambio irreversible de esquema | Migración idempotente; pruebas en rama de Supabase si se decide (D5) |

## 9. Decisiones que necesita del usuario
- **D0 — RESUELTA: ruta A (2026-12-09).** D1–D5 ya no aplican (eran de la ruta B). Texto original: ¿Seguir con Strava dado el §3.3? A) **Reducir:** hacer solo RF-S1–S3 (tokens fuera del cliente) y congelar Strava como fuente opcional del propietario (**recomendado**). B) Seguir completo con RF-W/L/C, aceptando el riesgo de términos y la caché de 7 días. C) Abandonar Strava y pasar a Garmin / subida de FIT / Intervals.icu como fuentes principales.
- **D1.** Si B: ¿consultar a Strava (soporte/API) si el cálculo de carga sobre los datos propios cumple 5.4 antes de implementar?
- **D2.** Ventana del backfill (90 días por defecto) y streams precargados (últimas 30).
- **D3.** Si B: ¿caducar los datos de Strava a los 7 días (pérdida de historial) o guardar solo lo derivado propio?
- **D4.** ¿Se aceptan «Powered by Strava» y los enlaces como parte del diseño?
- **D5.** ¿Probar las migraciones y funciones en una rama de Supabase antes de producción?

## 10. Pasos que solo puede ejecutar el usuario
1. Verificar que `VITE_STRAVA_CLIENT_SECRET` no existe en Vercel ni en `.env`, y rotar el secreto en <https://www.strava.com/settings/api> si no se hizo.
2. `supabase secrets set …` para los secretos nuevos (los nombres y comandos exactos irán en cada PR; yo no manejo valores).
3. Aplicar las migraciones 011/012 en producción (SQL Editor) y `node scripts/check-rls.mjs`.
4. `supabase functions deploy strava-webhook --no-verify-jwt`, `strava-worker`, `strava-token`, `strava-disconnect`.
5. Programar `pg_cron` (SQL provisto) y ejecutar `scripts/strava-subscription.mjs create` (una sola vez).
6. Comprobar el panel de Strava (capacidad, uso, dominio de retorno) y, si procede, solicitar el aumento de capacidad.

## 11. Notas
- La spec no cambia nada de código. Sin aprobación de D0 no se crea `tasks.md`.
- Fuentes: developers.strava.com (rate-limits, getting-started, webhooks); strava.com/legal/api y /legal/api_policy (efectivos 2026-06-01); nota de soporte 31798729397773 (2026-09-18).

---
Versión: 0.1.0 — 2026-12-09
