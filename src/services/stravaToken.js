import { supabase } from '../supabase';

/**
 * stravaToken — canje del código OAuth de Strava a través de la Edge Function
 * `strava-token` (supabase/functions/strava-token). La función guarda los tokens en
 * servidor (`strava_connections`) y solo devuelve `{ connected: true }`: ni el secreto
 * de cliente ni el access/refresh token llegan al navegador. El refresco y las
 * peticiones a Strava van por `strava-proxy` (services/stravaProxy.js).
 *
 * `supabase.functions.invoke` añade el JWT de la sesión en `Authorization`.
 */

const FUNCTION_NAME = 'strava-token';

/** Extrae el mensaje `{ error }` que devuelve la función, si lo hay. */
async function errorMessage(error) {
  try {
    const body = await error?.context?.json?.();
    if (body?.error) return body.error;
  } catch {
    // cuerpo no JSON: se usa el mensaje genérico
  }
  return error?.message || 'Error al obtener el token de Strava';
}

// Id público de la app de Strava (el mismo de la URL de autorización); el secreto no sale del servidor.
const CLIENT_ID = import.meta.env.VITE_STRAVA_CLIENT_ID;

async function invokeStravaToken(body) {
  const { data, error } = await supabase.functions.invoke(FUNCTION_NAME, {
    body: CLIENT_ID ? { ...body, client_id: String(CLIENT_ID) } : body,
  });
  if (error) throw new Error(await errorMessage(error));
  if (!data?.connected) throw new Error('Respuesta de token de Strava inválida');
  return data;
}

/** Canjea el `code` del callback OAuth; el servidor guarda los tokens y devuelve `{ connected: true }`. */
export function exchangeStravaCode(code) {
  return invokeStravaToken({ grant_type: 'authorization_code', code });
}
