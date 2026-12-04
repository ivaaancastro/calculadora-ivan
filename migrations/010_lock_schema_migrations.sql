-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 010_lock_schema_migrations
-- Description: Cierra public.schema_migrations (la 009 la crea): RLS activo y sin
--              privilegios para anon/authenticated. Solo la usan los administradores
--              (SQL Editor / service role). Ya aplicada en producción el 2026-12-04.
--              Idempotente. Depende de: 009.
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.schema_migrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.schema_migrations FROM anon, authenticated;

INSERT INTO public.schema_migrations (version, name)
VALUES ('010', '010_lock_schema_migrations')
ON CONFLICT (version) DO NOTHING;
