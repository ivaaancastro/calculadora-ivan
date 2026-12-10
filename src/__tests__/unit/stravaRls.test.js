// B8b PR 1 (RF-S1): la tabla de tokens de Strava no es accesible desde el navegador.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MIGRATIONS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../migrations');
const read = (f) => fs.readFileSync(path.join(MIGRATIONS_DIR, f), 'utf8');
const strip = (sql) => sql.replace(/--[^\n]*/g, '');
const all = () => fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort().map(read);

describe('migración 011: strava_connections', () => {
  const sql = strip(read('011_strava_connections.sql'));

  it('activa RLS y quita todo privilegio a anon y authenticated', () => {
    expect(sql).toMatch(/ALTER TABLE public\.strava_connections ENABLE ROW LEVEL SECURITY/);
    expect(sql).toMatch(/REVOKE ALL ON public\.strava_connections FROM anon, authenticated/);
  });

  it('no concede nada sobre la tabla (ni GRANT ni políticas)', () => {
    expect(sql).not.toMatch(/GRANT\s+[^;]*ON\s+(TABLE\s+)?public\.strava_connections/i);
    for (const m of all()) expect(strip(m)).not.toMatch(/CREATE\s+POLICY[^;]*ON\s+(public\.)?"?strava_connections/i);
  });

  it('las RPC de estado son SECURITY DEFINER con search_path fijo y solo para authenticated', () => {
    for (const fn of ['strava_status', 'strava_mark_synced']) {
      const def = sql.match(new RegExp(`CREATE OR REPLACE FUNCTION public\\.${fn}\\(\\)[\\s\\S]*?\\$\\$;`, 'i'))?.[0] ?? '';
      expect(def).toMatch(/SECURITY DEFINER/);
      expect(def).toMatch(/SET search_path = public/);
      expect(def).toMatch(/auth\.uid\(\)/);
      expect(sql).toMatch(new RegExp(`REVOKE EXECUTE ON FUNCTION public\\.${fn}\\(\\)\\s+FROM PUBLIC, anon`));
      expect(sql).toMatch(new RegExp(`GRANT\\s+EXECUTE ON FUNCTION public\\.${fn}\\(\\)\\s+TO authenticated`));
    }
  });

  it('strava_status nunca devuelve tokens', () => {
    const def = sql.match(/FUNCTION public\.strava_status\(\)[\s\S]*?\$\$;/)?.[0] ?? '';
    expect(def).not.toMatch(/access_token|refresh_token/);
  });

  it('es la fase EXPAND: no borra columnas de profiles', () => {
    expect(sql).not.toMatch(/ALTER TABLE public\.profiles[\s\S]*DROP COLUMN/i);
    expect(sql).not.toMatch(/DROP COLUMN/i);
  });
});
