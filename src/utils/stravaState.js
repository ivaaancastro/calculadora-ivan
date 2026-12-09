/**
 * Estado visible de la sincronización con Strava (B8b).
 * Strava limita por ventanas de 15 min que se reinician en :00/:15/:30/:45, así que tras un 429
 * la espera acaba en el siguiente cuarto de hora. La espera vive en sessionStorage: sobrevive a
 * recargar la pestaña pero no a cerrarla (no es dato del usuario).
 */
import { formatRelativeTime } from './dates';

/** `VITE_STRAVA_ENABLED=false` oculta Strava (por defecto activo): salida rápida si Strava revoca el acceso. */
export const STRAVA_ENABLED = import.meta.env.VITE_STRAVA_ENABLED !== 'false';

const WAIT_KEY = 'forma.strava.waitUntil';
const QUARTER = 15 * 60 * 1000;

export const nextQuarterHour = (now = Date.now()) => (Math.floor(now / QUARTER) + 1) * QUARTER;

export const loadWaitUntil = (now = Date.now()) => {
    try {
        const v = Number(sessionStorage.getItem(WAIT_KEY));
        return v > now ? v : null;
    } catch { return null; }
};

export const saveWaitUntil = (ms) => {
    try {
        if (ms) sessionStorage.setItem(WAIT_KEY, String(ms));
        else sessionStorage.removeItem(WAIT_KEY);
    } catch { /* sin almacenamiento: la espera queda solo en memoria */ }
};

const hhmm = (ms) => new Date(ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

/**
 * @returns {{kind:'reconnect'|'wait'|'ok', badge:string|null, text:string, canSync:boolean}}
 * `text` es la línea corta bajo/junto al botón.
 */
export const stravaSyncView = ({ status, lastSyncAt, waitUntil, now = Date.now() }) => {
    if (status === 'reauth_required') {
        return { kind: 'reconnect', badge: null, text: 'Hay que volver a conectar Strava', canSync: false };
    }
    if (waitUntil && waitUntil > now) {
        return { kind: 'wait', badge: null, text: `Strava pide esperar; vuelve a las ${hhmm(waitUntil)}`, canSync: false };
    }
    const rel = formatRelativeTime(lastSyncAt, now);
    const fresh = lastSyncAt && now - new Date(lastSyncAt).getTime() < 24 * 3600 * 1000;
    return {
        kind: 'ok',
        badge: fresh ? 'Al día' : null,
        text: rel ? `Última sincronización ${rel}` : 'Aún sin sincronizar',
        canSync: true,
    };
};
