# Spec · fix/rls-publico — cerrar las políticas RLS públicas

- **ID:** spec-rls-publico · **Autor:** agente (sesión de seguridad) · **Fecha:** 2026-12-04 · **Estado:** implementada (009 y 010 aplicadas en producción el 2026-12-04)
- **Prioridad:** URGENTE (exposición activa en producción)

## 1. Objetivo
Que con la clave anónima (pública en el bundle) no se pueda leer, editar ni borrar nada de otros usuarios, y que una política así no pueda volver a entrar sin que falle un test.

## 2. Hallazgos (solo metadatos de `pg_policies`, `pg_class`, `pg_proc`, `storage.buckets`; ninguna fila leída)
Proyecto `ipquvbdzuhbsgczqkwuy`, consulta del 2026-12-04.

| # | Hallazgo | Gravedad |
|---|----------|----------|
| H1 | `profiles`: política `"Public Access Profiles"`, `ALL`, `USING true`, rol `public`. Anula las políticas de dueño (las permisivas se suman). `profiles` guarda `intervals_api_key`, `strava_access_token`/`refresh_token` y `user_settings`. | Crítica |
| H2 | `activities`: política `"Public Access"`, `ALL`, `USING true`, rol `public`. Lectura/edición/borrado de todas las actividades. | Crítica |
| H3 | Storage `avatars`: `INSERT` y `UPDATE` abiertos a `public` (anon) con solo `bucket_id = 'avatars'`; sin límite de tamaño ni de tipo; ruta sin carpeta de dueño. Cualquiera puede subir ficheros o sobrescribir avatares ajenos. | Media |
| H4 | `public.delete_user()` (`SECURITY DEFINER`) ejecutable por `anon`. Sin sesión lanza «Not logged in», así que no es explotable, pero no debe estar expuesta. | Baja |
| H5 | `anon` y `authenticated` tienen `TRUNCATE`, `TRIGGER`, `REFERENCES` (y `ALL`) sobre las 5 tablas. PostgREST no expone `TRUNCATE`, pero RLS no lo cubre; es privilegio de más. `anon` no necesita ningún acceso a estas tablas. | Baja |
| H6 | Políticas duplicadas/solapadas en `activities` (5 de dueño) y `planned_workouts` (5). Inofensivas (todas de dueño), solo ruido. | Info |
| OK | `events`, `planned_workouts`, `wellness_data`: solo políticas de dueño. RLS activo en las 5 tablas. No hay vistas ni otras funciones en `public`. Bucket `avatars` público (por diseño: se sirve por URL). | — |

Contexto de datos (solo conteos): 538 actividades, 2 perfiles, 1 usuario con actividades, 0 filas sin `user_id`. Todo es de un dueño identificable, así que las políticas de dueño cubren el 100 % de las filas.

## 3. Comprobación previa: ¿bastan las políticas de dueño?
Mapa de flujos de la app (código en `src/`) frente a las políticas existentes en producción:

| Flujo | Operación | Política que lo cubre |
|-------|-----------|-----------------------|
| Login / sesión | Auth, no toca tablas | — |
| Leer perfil (`useProfileQuery`, ProfilePage, syncs) | `profiles` SELECT | «Dueño ve su perfil» |
| Alta de perfil (`useProfileQuery.ts:151`) | `profiles` INSERT con `user_id` propio | «Dueño crea su perfil» |
| Editar perfil / guardar tokens (`useStravaSync`, `StravaCallback`, `useIntervalsSync`) | `profiles` UPDATE | «Dueño edita su perfil» |
| Leer / alta / edición / borrado de actividades | `activities` S/I/U/D | 4 políticas «Dueño …» + «Users can manage…» |
| Planes, eventos, wellness | las 3 tablas | solo dueño (ya hoy) |
| Sync Intervals/Strava en cliente | `activities` upsert con `user_id` propio | `ALL` de dueño con `WITH CHECK` |
| Edge Functions `intervals-proxy` y `strava-token` | Crean el cliente con `SUPABASE_ANON_KEY` + `Authorization` del usuario (no service role) y solo llaman a `auth.getUser()`; no leen tablas | No dependen de políticas de tabla |
| Borrado de cuenta | RPC `delete_user()` `SECURITY DEFINER` (owner `postgres`, salta RLS) | No depende de políticas |
| Borrar perfil directamente | La app no lo hace (no hay `.from('profiles').delete`) | n/a (no hay política DELETE de dueño; no hace falta) |
| Avatares | `storage.objects` INSERT/SELECT en `avatars` | Ver H3 |

Conclusión: ningún flujo usa acceso anónimo; todos van con sesión y `user_id = auth.uid()`. Antes de aplicar se repite la comprobación (ver §5, paso P0): políticas de dueño presentes y 0 filas con `user_id` nulo.

## 4. Requisitos
- **RF-1** Migración `migrations/009_drop_public_rls.sql`, idempotente:
  - `DROP POLICY IF EXISTS "Public Access" ON public.activities;`
  - `DROP POLICY IF EXISTS "Public Access Profiles" ON public.profiles;`
  - `REVOKE ALL ON public.{activities,profiles,events,planned_workouts,wellness_data} FROM anon;` y `REVOKE TRUNCATE, TRIGGER, REFERENCES` de `authenticated` (H5).
  - `REVOKE EXECUTE ON FUNCTION public.delete_user() FROM PUBLIC, anon;` manteniendo el de `authenticated` (H4).
  - Garantizar las políticas de dueño de `profiles` (`CREATE POLICY` solo si faltan) para que un entorno nuevo desde las migraciones quede igual que producción; hoy `profiles` no las define en el repo.
  - Registro en `schema_migrations` (tabla que hoy no existe en producción; se crea con la 000 si falta, sin tocar datos).
- **RF-2 (decisión del PM, ver §8)** Avatares: `INSERT`/`UPDATE` solo `authenticated` y solo en la carpeta propia: `(storage.foldername(name))[1] = auth.uid()::text`; `UPDATE` con `USING` y `WITH CHECK`; límite de 2 MB y tipos de imagen en el bucket. Cambio de app mínimo en `ProfilePage.jsx`: `filePath = ${user.id}/${uuid}.${ext}`. Los avatares ya subidos siguen visibles (SELECT público).
- **RF-3** Test `src/__tests__/unit/rlsPolicies.test.js` que lee todas las migraciones, calcula el estado final de políticas (CREATE/DROP POLICY) y falla si queda alguna `USING (true)` o `WITH CHECK (true)` para `public`/`anon`/`authenticated` (salvo lista blanca explícita: SELECT de `storage.objects` del bucket público `avatars`, que filtra por `bucket_id`, no es `true`). Incluye un caso positivo de fixture que prueba que el detector detecta la política mala, y comprueba que 009 elimina por nombre las dos políticas.
- **RF-4** `scripts/check-rls.mjs` (manual, no entra en `verify` ni en CI porque necesita la URL y clave anónima, que son públicas pero distintas por entorno): con la anon key pide `activities` y `profiles` con `Prefer: count=exact` y `limit=0`/`select=user_id` y falla si el recuento ≠ 0 o la escritura (PATCH con filtro imposible, `id=eq.-1`) no responde 0 filas. Nunca imprime filas.
- **RF-5** Documentar en `migrations/README.md` (fila 009 y regla «prohibido `USING (true)`») y CHANGELOG/MEMORY.

## 5. Procedimiento de aplicación a producción (solo con aprobación explícita del usuario)
El repo documenta aplicar migraciones pegándolas en Supabase SQL Editor (`migrations/README.md`); la tabla de versionado no existe en producción. Se hará **igual, con el mismo SQL**, ejecutado por el MCP de Supabase (`apply_migration`), que es equivalente a SQL Editor, y se pedirá el visto bueno inmediatamente antes.
- **P0** (solo lectura, antes): confirmar que las 4+3 políticas de dueño siguen y que no hay filas con `user_id` nulo (conteos).
- **P1** Aplicar 009 (una transacción). Reversible: el rollback es recrear las dos políticas con el SQL guardado en la spec, solo si algo se rompe (no debería).
- **P2** Verificar con `scripts/check-rls.mjs` (petición anónima: 0 filas, escritura 0 filas) y `pg_policies` (no queda `true`). Probar con sesión real que la app carga, guarda perfil y sincroniza (navegador integrado, sin imprimir datos).
- **P3** Si el PM lo decide, rotar tokens de `profiles` (ver §6).

## 6. Rotación de credenciales (decisión del usuario)
Las políticas públicas permitían leer `profiles` (tokens de Strava, API key de Intervals.icu). No hay forma de saber si alguien las leyó: los logs de la API no guardan cuerpos de respuesta. Aplicar el arreglo no basta si hubo acceso previo. Recomendación: **rotar** (a) la API key de Intervals.icu (Intervals → Settings → Developer Settings → regenerar) y (b) los tokens de Strava (revocar el acceso de la app en strava.com/settings/apps; la app pedirá reconectar y generará tokens nuevos). Tras rotar, vaciar los valores viejos en BD con este SQL, que ejecuta el usuario (no lo ejecuta el agente) y que solo borra las columnas de tokens del propio perfil:
```sql
update public.profiles set intervals_api_key = null, strava_access_token = null, strava_refresh_token = null;
```
La clave anónima (`anon`) es pública por diseño y no se rota. Si además se quiere descartar abuso, se puede rotar el JWT secret, pero cierra todas las sesiones y no es necesario por este fallo. Estimo que `delete_user` y la clave `service_role` no estuvieron expuestas.

## 7. Criterios de aceptación
- [ ] `pg_policies` sin políticas con `qual = true` o `with_check = true` salvo la lista blanca.
- [ ] Petición anónima a `activities` y `profiles`: 0 filas; PATCH/DELETE anónimo: 0 filas afectadas.
- [ ] La app (con sesión) lee, crea, edita y borra actividades, guarda perfil y sincroniza igual que antes.
- [ ] El test falla al añadir una migración con `CREATE POLICY ... USING (true)` y pasa con el estado final.
- [ ] `npm run verify` en verde; CI < 5 min.
- [ ] CHANGELOG y MEMORY actualizados.

## 8. Decisiones que necesito del PM/usuario
1. ¿Incluir RF-2 (avatares, con el pequeño cambio de ruta en `ProfilePage.jsx`) en este PR o aparte? Recomiendo en este PR: es la misma clase de fallo.
2. ¿Rotar tokens (§6)? Recomendado sí, tras aplicar la migración.
3. Autorización explícita para aplicar 009 en producción cuando el PR esté listo (o antes del merge, dado que es urgente: recomiendo aplicar primero, mergear después, porque la migración es idempotente).

## 9. Fuera de alcance
Cambiar el modelo de auth, activar `FORCE ROW LEVEL SECURITY`, limpiar políticas duplicadas de dueño (H6, sin riesgo; se puede hacer en una migración posterior).

## 10. Resultado en producción (2026-12-04)
- 009 aplicada con `apply_migration` (autorizado por el usuario); 010 (`schema_migrations` con RLS y sin privilegios) aplicada aparte y recogida en el repo.
- `pg_policies`: ninguna política con `true` en `public` ni `storage` (el SELECT de avatares filtra por bucket).
- Clave anónima (`scripts/check-rls.mjs`, claves legacy y publishable): `permission denied` (42501) en lectura, PATCH y DELETE de las 5 tablas: 0 filas, 0 escrituras.
- Simulación con rol `authenticated` y el `sub` del dueño (solo conteos, transacción con rollback): ve sus 538 actividades, su perfil (1 de 2) y su bienestar. Las políticas de dueño cubren los flujos.
- Pendiente fuera del PR: la rotación de tokens, que ejecuta el usuario (§6). Subir avatares con la web anterior al release falla.
