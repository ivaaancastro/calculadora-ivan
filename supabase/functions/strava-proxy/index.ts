// Supabase Edge Function: strava-proxy
// El navegador ya no ve el access token de Strava: pide aquí tres operaciones de lectura y la
// función añade el token (guardado en `strava_connections`, solo accesible con la service role).
// Lista blanca: `activities`, `streams` y `laps` (ver _shared/stravaOps.ts). No es un proxy
// genérico (Strava API Policy 5.16): no acepta URL ni rutas libres.
// Despliegue: supabase functions deploy strava-proxy (con JWT; ver README).
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { adminClient, allowedOrigin, authUser, cors, json } from "../_shared/http.ts";
import { getAccessToken } from "../_shared/stravaToken.ts";
import { buildStravaUrl } from "../_shared/stravaOps.ts";

const FETCH_TIMEOUT_MS = 20_000;

serve(async (req) => {
  const origin = allowedOrigin(req.headers.get("Origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405, origin);

  try {
    const user = await authUser(req);
    if (!user) return json({ error: "No autorizado" }, 401, origin);

    let body;
    try { body = await req.json(); } catch { return json({ error: "JSON esperado" }, 400, origin); }
    const built = buildStravaUrl(body);
    if ("error" in built) return json({ error: built.error }, 400, origin);

    const admin = adminClient();
    const tk = await getAccessToken(admin, user.id);
    if ("error" in tk) {
      if (tk.error === "not_connected") return json({ error: "No conectado a Strava" }, 404, origin);
      if (tk.error === "reauth_required") return json({ error: "reauth_required" }, 401, origin);
      return json({ error: "Error con Strava" }, tk.error === "server_config" ? 500 : 502, origin);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(built.url, { headers: { Authorization: `Bearer ${tk.token}` }, signal: controller.signal });
    } catch {
      return json({ error: "Error consultando Strava" }, 504, origin);
    } finally {
      clearTimeout(timeoutId);
    }

    if (res.status === 429) {
      // Cuenta del 15 min y diaria, para que el cliente pare y avise (el cliente no reintenta).
      return json({
        error: "rate_limit",
        limit: res.headers.get("x-ratelimit-limit"),
        usage: res.headers.get("x-ratelimit-usage"),
      }, 429, origin);
    }
    if (res.status === 401) {
      await admin.from("strava_connections")
        .update({ status: "reauth_required", updated_at: new Date().toISOString() })
        .eq("user_id", user.id);
      return json({ error: "reauth_required" }, 401, origin);
    }
    if (res.status === 404) return json({ error: "not_found" }, 404, origin);
    if (!res.ok) {
      console.error(`strava-proxy: Strava respondió ${res.status}`);
      return json({ error: "Error de Strava", upstream_status: res.status }, 502, origin);
    }

    return new Response(await res.text(), {
      status: 200,
      headers: { ...cors(origin), "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("strava-proxy error:", err instanceof Error ? err.name : "desconocido");
    return json({ error: "Error interno del servidor" }, 500, origin);
  }
});
