-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 011_strava_connections
-- Description: Tokens de Strava fuera del alcance del navegador (B8b, PR 1, paso EXPAND).
--              Crea public.strava_connections con RLS activa y SIN políticas ni
--              privilegios para anon/authenticated: solo la leen y escriben las Edge
--              Functions con la service role. El cliente pregunta el estado por
--              strava_status() y no ve nunca un token.
--              NO toca las columnas strava_* de profiles (las borra la 012, aparte,
--              cuando el cliente nuevo esté en producción y verificado).
--              Spec: docs/branches/feat/b8b-strava/spec.md (RF-S1, RF-S2).
--              Idempotente. Depende de: 009, 010.
-- Rollback (antes de la 012; el cliente antiguo sigue usando profiles):
--   DROP FUNCTION IF EXISTS public.strava_mark_synced();
--   DROP FUNCTION IF EXISTS public.strava_status();
--   DROP TABLE IF EXISTS public.strava_connections;
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.strava_connections (
  user_id       uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token  text        NOT NULL,
  refresh_token text        NOT NULL,
  expires_at    bigint      NOT NULL,                       -- epoch en segundos
  athlete_id    bigint,
  status        text        NOT NULL DEFAULT 'active'
                CHECK (status IN ('active', 'reauth_required')),
  connected_at  timestamptz NOT NULL DEFAULT now(),
  last_sync_at  timestamptz,
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- RLS desde el primer día: activa, sin ninguna política y sin privilegios de cliente.
ALTER TABLE public.strava_connections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.strava_connections FROM anon, authenticated;

-- Copia los tokens actuales de profiles (si no hay fecha de caducidad, 0 = refrescar ya).
INSERT INTO public.strava_connections (user_id, access_token, refresh_token, expires_at)
SELECT p.user_id, p.strava_access_token, p.strava_refresh_token, COALESCE(p.strava_expires_at, 0)::bigint
  FROM public.profiles p
 WHERE p.strava_access_token  IS NOT NULL
   AND p.strava_refresh_token IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;

-- Estado para el cliente: nunca devuelve tokens.
CREATE OR REPLACE FUNCTION public.strava_status()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT jsonb_build_object('connected', true, 'status', c.status, 'last_sync_at', c.last_sync_at)
       FROM public.strava_connections c
      WHERE c.user_id = auth.uid()),
    jsonb_build_object('connected', false, 'status', NULL, 'last_sync_at', NULL)
  );
$$;

-- Marca la última sincronización correcta (la usa la UI en el PR 2).
CREATE OR REPLACE FUNCTION public.strava_mark_synced()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.strava_connections
     SET last_sync_at = now(), updated_at = now()
   WHERE user_id = auth.uid();
$$;

REVOKE EXECUTE ON FUNCTION public.strava_status()      FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.strava_mark_synced() FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.strava_status()      TO authenticated;
GRANT  EXECUTE ON FUNCTION public.strava_mark_synced() TO authenticated;

INSERT INTO public.schema_migrations (version, name)
VALUES ('011', '011_strava_connections')
ON CONFLICT (version) DO NOTHING;

SELECT '011_strava_connections ✓' AS status;
