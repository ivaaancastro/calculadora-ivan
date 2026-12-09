// Operaciones permitidas de `strava-proxy` (lista blanca). Sin imports remotos para poder
// probarlo con Vitest (src/__tests__/unit/stravaProxyOps.test.ts). Nada de URL libre.

export const STRAVA_API = "https://www.strava.com/api/v3";
export const STREAM_KEYS = "time,heartrate,watts,velocity_smooth,altitude,cadence,latlng";

export type ProxyRequest = { op?: unknown; params?: Record<string, unknown> | null };
export type UrlResult = { url: string } | { error: string };

const toInt = (v: unknown, min: number, max: number): number | null => {
  const n = typeof v === "string" && /^\d{1,15}$/.test(v) ? Number(v) : v;
  return typeof n === "number" && Number.isSafeInteger(n) && n >= min && n <= max ? n : null;
};

/** Traduce `{ op, params }` a la URL de Strava, o devuelve el motivo del rechazo. */
export function buildStravaUrl(body: ProxyRequest | null): UrlResult {
  const p = body?.params ?? {};
  switch (body?.op) {
    case "activities": {
      const page = p.page === undefined ? 1 : toInt(p.page, 1, 1000);
      const perPage = p.per_page === undefined ? 200 : toInt(p.per_page, 1, 200);
      if (page === null || perPage === null) return { error: "page o per_page inválidos" };
      let url = `${STRAVA_API}/athlete/activities?per_page=${perPage}&page=${page}`;
      if (p.after !== undefined) {
        const after = toInt(p.after, 0, 4_102_444_800);
        if (after === null) return { error: "after inválido" };
        url += `&after=${after}`;
      }
      return { url };
    }
    case "streams":
    case "laps": {
      const id = toInt(p.id, 1, Number.MAX_SAFE_INTEGER);
      if (id === null) return { error: "id inválido" };
      return body.op === "streams"
        ? { url: `${STRAVA_API}/activities/${id}/streams?keys=${STREAM_KEYS}&key_by_type=true` }
        : { url: `${STRAVA_API}/activities/${id}/laps` };
    }
    default:
      return { error: "op no permitida" };
  }
}
