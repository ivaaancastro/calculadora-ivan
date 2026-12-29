/**
 * stravaApp — vuelta a la app de iOS tras autorizar en Strava.
 *
 * Strava redirige a la web (`/strava-callback`, el único `redirect_uri` registrado). Si la
 * autorización empezó en la app, la URL de Strava lleva `state=forma-app` y la web reenvía el
 * resultado al esquema propio `forma://strava-callback`, que la app captura (`appUrlOpen`).
 * El código es de un solo uso y solo el servidor puede canjearlo (necesita el secreto).
 */

export const STRAVA_APP_STATE = 'forma-app';
const APP_RETURN = 'forma://strava-callback';

/** URL `forma://strava-callback?...` con el `code` o el `error` que devolvió Strava. */
export function buildAppReturnUrl(params) {
  const out = new URLSearchParams();
  const code = params.get('code');
  const error = params.get('error');
  if (code) out.set('code', code);
  else out.set('error', error || 'missing_code');
  return `${APP_RETURN}?${out.toString()}`;
}

/** Interpreta una URL recibida por la app: `{ code }`, `{ error }` o `null` si no es nuestra. */
export function parseStravaReturn(url) {
  if (typeof url !== 'string' || !url.startsWith(`${APP_RETURN}?`)) return null;
  const params = new URLSearchParams(url.slice(APP_RETURN.length + 1));
  const code = params.get('code');
  if (code) return { code };
  return { error: params.get('error') || 'missing_code' };
}
