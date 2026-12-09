-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 009_drop_public_rls
-- Description: Cierra las políticas RLS públicas (USING true) de activities y
--              profiles, quita privilegios sobrantes de anon/authenticated,
--              restringe la ejecución de delete_user() y los avatares al dueño.
--              Spec: docs/branches/fix/rls-publico/spec.md
--              Idempotente. Depende de: 000, 002, 003, 008.
-- Rollback (solo si algo se rompe, no debería):
--   CREATE POLICY "Public Access" ON public.activities FOR ALL USING (true);
--   CREATE POLICY "Public Access Profiles" ON public.profiles FOR ALL USING (true);
-- ─────────────────────────────────────────────────────────────────────────────

-- 0. Tabla de versionado (la 000 no llegó a ejecutarse en producción)
CREATE TABLE IF NOT EXISTS public.schema_migrations (
  version    VARCHAR PRIMARY KEY,
  name       TEXT NOT NULL,
  applied_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 1. Políticas públicas creadas a mano desde el panel (anulaban las de dueño)
DROP POLICY IF EXISTS "Public Access" ON public.activities;
DROP POLICY IF EXISTS "Public Access Profiles" ON public.profiles;

-- 2. profiles: asegurar las políticas de dueño (en producción ya existen; así un
--    entorno nuevo desde las migraciones queda igual)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Dueño ve su perfil') THEN
    CREATE POLICY "Dueño ve su perfil" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Dueño crea su perfil') THEN
    CREATE POLICY "Dueño crea su perfil" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Dueño edita su perfil') THEN
    CREATE POLICY "Dueño edita su perfil" ON public.profiles FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 3. Privilegios: anon no necesita nada en estas tablas; authenticated, solo CRUD
REVOKE ALL ON public.activities, public.profiles, public.events,
              public.planned_workouts, public.wellness_data FROM anon;
REVOKE TRUNCATE, TRIGGER, REFERENCES ON public.activities, public.profiles, public.events,
              public.planned_workouts, public.wellness_data FROM authenticated;

-- 4. delete_user(): solo usuarios con sesión
REVOKE EXECUTE ON FUNCTION public.delete_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_user() TO authenticated;

-- 5. Avatares: solo con sesión y en la carpeta propia (<uid>/<fichero>); lectura pública
UPDATE storage.buckets
   SET file_size_limit = 2097152,
       allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/gif']
 WHERE id = 'avatars';

DROP POLICY IF EXISTS "Anyone can upload an avatar." ON storage.objects;
DROP POLICY IF EXISTS "Anyone can update an avatar." ON storage.objects;
DROP POLICY IF EXISTS "Users upload avatars to own folder" ON storage.objects;
DROP POLICY IF EXISTS "Users update own avatars" ON storage.objects;

CREATE POLICY "Users upload avatars to own folder"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users update own avatars"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

INSERT INTO public.schema_migrations (version, name)
VALUES ('009', '009_drop_public_rls')
ON CONFLICT (version) DO NOTHING;

SELECT '009_drop_public_rls ✓' AS status;
