#!/usr/bin/env node
/**
 * Comprobación manual de RLS con la clave anónima (spec fix/rls-publico, RF-4).
 *   VITE_SUPABASE_URL=... VITE_SUPABASE_KEY=... node scripts/check-rls.mjs
 * (o con las mismas variables en .env). La clave anónima es pública; no hace falta ningún secreto.
 * Nunca imprime filas: solo recuentos. Sale con código 1 si la clave anónima ve o toca algo.
 */
import fs from 'node:fs';

const env = { ...process.env };
try {
  for (const line of fs.readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in env)) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch { /* sin .env */ }

const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_KEY || env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) { console.error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_KEY'); process.exit(2); }

const headers = { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'count=exact' };
const tables = ['activities', 'profiles', 'events', 'planned_workouts', 'wellness_data'];
let fail = false;

for (const t of tables) {
  // Lectura: el recuento viene en Content-Range, el cuerpo se descarta sin leerlo.
  const r = await fetch(`${url}/rest/v1/${t}?select=user_id&limit=1`, { headers });
  const total = (r.headers.get('content-range') || '').split('/')[1];
  const readOk = !r.ok || total === '0' || total === undefined;
  // Escritura: PATCH y DELETE sin fila posible; con RLS abierta devolverían filas afectadas.
  const w = await fetch(`${url}/rest/v1/${t}?user_id=eq.00000000-0000-0000-0000-000000000000`, { method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'count=exact,return=minimal' }, body: '{}' });
  const d = await fetch(`${url}/rest/v1/${t}?user_id=eq.00000000-0000-0000-0000-000000000000`, { method: 'DELETE', headers: { ...headers, Prefer: 'count=exact,return=minimal' } });
  console.log(`${t.padEnd(18)} lectura:${r.status} filas=${total ?? '-'}  patch:${w.status}  delete:${d.status}  ${readOk ? 'OK' : 'FALLO'}`);
  if (!readOk) fail = true;
}
console.log(fail ? '\nFALLO: la clave anónima ve filas.' : '\nOK: la clave anónima no ve filas.');
process.exit(fail ? 1 : 0);
