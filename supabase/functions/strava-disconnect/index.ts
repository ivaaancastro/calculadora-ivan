// Supabase Edge Function: strava-disconnect
// Revoca el acceso en Strava (deauthorize), borra la conexión guardada y vacía los tokens
// heredados de `profiles` (hasta que la migración 012 quite esas columnas).
// No borra actividades. Despliegue: supabase functions deploy strava-disconnect (con JWT).
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { adminClient, allowedOrigin, authUser, cors, json } from "../_shared/http.ts";
import { getAccessToken } from "../_shared/stravaToken.ts";

serve(async (req) => {
  const origin = allowedOrigin(req.headers.get("Origin"));
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405, origin);

  try {
    const user = await authUser(req);
    if (!user) return json({ error: "No autorizado" }, 401, origin);
    const admin = adminClient();

    // Mejor esfuerzo: si el token ya no sirve, igualmente se borra lo local.
    const tk = await getAccessToken(admin, user.id);
    if ("token" in tk) {
      try {
        await fetch("https://www.strava.com/oauth/deauthorize", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ access_token: tk.token }).toString(),
          signal: AbortSignal.timeout(10_000),
        });
      } catch {
        console.error("strava-disconnect: no se pudo revocar en Strava");
      }
    }

    const { error } = await admin.from("strava_connections").delete().eq("user_id", user.id);
    if (error) return json({ error: "No se pudo borrar la conexión" }, 500, origin);
    await admin.from("profiles")
      .update({ strava_access_token: null, strava_refresh_token: null, strava_expires_at: null })
      .eq("user_id", user.id);

    return json({ disconnected: true }, 200, origin);
  } catch (err) {
    console.error("strava-disconnect error:", err instanceof Error ? err.name : "desconocido");
    return json({ error: "Error interno del servidor" }, 500, origin);
  }
});
