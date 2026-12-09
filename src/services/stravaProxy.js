import { supabase } from '../supabase';

/**
 * stravaProxy — lecturas de Strava a través de la Edge Function `strava-proxy`.
 * El navegador no ve nunca el access token: la función lo lee de `strava_connections`
 * (service role), lo refresca si caduca y llama a Strava. Lista blanca de operaciones:
 *   'activities' { page, per_page, after } · 'streams' { id } · 'laps' { id }
 * Errores: `StravaApiError.status` = 429 (límite de Strava: parar), 401 (hay que reconectar),
 * 404 (no existe o no hay streams) u otro.
 */

export class StravaApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'StravaApiError';
    this.status = status;
  }
}

async function errorFrom(error) {
  const status = error?.context?.status;
  let message = error?.message || 'Error conectando con Strava';
  try {
    const body = await error?.context?.json?.();
    if (body?.error) message = body.error;
  } catch {
    // cuerpo no JSON: mensaje genérico
  }
  return new StravaApiError(message, status);
}

export async function stravaProxy(op, params = {}) {
  const { data, error } = await supabase.functions.invoke('strava-proxy', { body: { op, params } });
  if (error) throw await errorFrom(error);
  return data;
}

/** Revoca el acceso en Strava y borra la conexión guardada (Edge Function `strava-disconnect`). */
export async function disconnectStravaServer() {
  const { error } = await supabase.functions.invoke('strava-disconnect');
  if (error) throw await errorFrom(error);
}

/** Estado de la conexión sin tokens: `{ connected, status, last_sync_at }` (RPC `strava_status`). */
export async function fetchStravaStatus() {
  const { data, error } = await supabase.rpc('strava_status');
  // Sin la migración 011 la RPC no existe: se marca `unavailable` para no mostrar «Conectar».
  if (error) return { connected: false, status: null, last_sync_at: null, unavailable: true };
  return data ?? { connected: false, status: null, last_sync_at: null };
}

/** Anota en el servidor que la sincronización terminó bien; devuelve la hora o null si falla. */
export async function markStravaSynced() {
  const { error } = await supabase.rpc('strava_mark_synced');
  return error ? null : new Date().toISOString();
}
