// Spec fix/rls-publico (RF-3): ninguna migración puede dejar una política RLS abierta (USING/WITH CHECK true).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MIGRATIONS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../migrations');

const stripComments = (sql) => sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const norm = (t) => t.replace(/^public\./, '').replace(/"/g, '').trim();

/** Estado final de políticas tras aplicar, en orden, los CREATE/DROP POLICY de las migraciones. */
export function finalPolicies(files) {
  const policies = new Map(); // "tabla::nombre" -> sentencia
  for (const sql of files) {
    const clean = stripComments(sql);
    const re = /(DROP\s+POLICY\s+(?:IF\s+EXISTS\s+)?"([^"]+)"\s+ON\s+([\w."]+))|(CREATE\s+POLICY\s+"([^"]+)"\s+ON\s+([\w."]+)([^;]*);)/gi;
    let m;
    while ((m = re.exec(clean))) {
      if (m[1]) policies.delete(`${norm(m[3])}::${m[2]}`);
      else policies.set(`${norm(m[6])}::${m[5]}`, m[7]);
    }
  }
  return policies;
}

const isOpen = (stmt) => /\b(USING|WITH\s+CHECK)\s*\(\s*true\s*\)/i.test(stmt);
export const openPolicies = (policies) => [...policies].filter(([, s]) => isOpen(s)).map(([k]) => k);

const readMigrations = () => fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()
  .map((f) => fs.readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8'));

describe('RLS: sin políticas abiertas', () => {
  it('el detector encuentra una política USING (true)', () => {
    const bad = finalPolicies(['CREATE POLICY "Public Access" ON public.activities FOR ALL USING (true);']);
    expect(openPolicies(bad)).toEqual(['activities::Public Access']);
  });

  it('un DROP posterior la elimina del estado final', () => {
    const ok = finalPolicies([
      'CREATE POLICY "Public Access" ON public.activities FOR ALL USING (true);',
      'DROP POLICY IF EXISTS "Public Access" ON public.activities;',
    ]);
    expect(openPolicies(ok)).toEqual([]);
  });

  it('las migraciones del repo no dejan ninguna política abierta', () => {
    expect(openPolicies(finalPolicies(readMigrations()))).toEqual([]);
  });

  it('la 009 elimina por nombre las dos políticas públicas de producción', () => {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, '009_drop_public_rls.sql'), 'utf8');
    expect(sql).toMatch(/DROP POLICY IF EXISTS "Public Access" ON public\.activities/);
    expect(sql).toMatch(/DROP POLICY IF EXISTS "Public Access Profiles" ON public\.profiles/);
  });

  it('los avatares solo se suben con sesión y en la carpeta propia', () => {
    const p = finalPolicies(readMigrations());
    const up = p.get('storage.objects::Users upload avatars to own folder');
    expect(up).toMatch(/TO authenticated/);
    expect(up).toMatch(/foldername\(name\)\)\[1\] = auth\.uid\(\)::text/);
    expect(p.has('storage.objects::Anyone can upload an avatar.')).toBe(false);
    expect(p.has('storage.objects::Anyone can update an avatar.')).toBe(false);
  });

  it('strava_connections (tokens) no tiene ninguna política: solo la service role la toca (B8b)', () => {
    const keys = [...finalPolicies(readMigrations())].map(([k]) => k);
    expect(keys.filter((k) => k.startsWith('strava_connections::'))).toEqual([]);
  });
});
