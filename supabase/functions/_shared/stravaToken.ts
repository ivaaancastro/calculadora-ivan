// Token de Strava en servidor: lectura de `strava_connections` y refresco con control de carrera.
// El refresh token rota: dos refrescos a la vez dejarían a uno con un token muerto. Se usa
// comparar-y-cambiar (`update … where refresh_token = <el leído>`): quien pierde la carrera relee
// y usa el token del ganador. Un `invalid_grant` real marca `reauth_required` (no borra nada).
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

const STRAVA_TOKEN_URL = "https://www.strava.com/oauth/token";
const FETCH_TIMEOUT_MS = 10_000;
const MARGIN_SECONDS = 300;

export type TokenResult =
  | { token: string }
  | { error: "not_connected" | "reauth_required" | "server_config" | "upstream" };

type Row = { access_token: string; refresh_token: string; expires_at: number; status: string };

const readRow = async (admin: SupabaseClient, userId: string): Promise<Row | null> => {
  const { data } = await admin
    .from("strava_connections")
    .select("access_token, refresh_token, expires_at, status")
    .eq("user_id", userId)
    .maybeSingle();
  return (data as Row | null) ?? null;
};

export async function getAccessToken(admin: SupabaseClient, userId: string): Promise<TokenResult> {
  const row = await readRow(admin, userId);
  if (!row) return { error: "not_connected" };
  if (row.status === "reauth_required") return { error: "reauth_required" };
  if (row.expires_at - MARGIN_SECONDS > Math.floor(Date.now() / 1000)) return { token: row.access_token };

  const clientId = Deno.env.get("STRAVA_CLIENT_ID");
  const clientSecret = Deno.env.get("STRAVA_CLIENT_SECRET");
  if (!clientId || !clientSecret) {
    console.error("strava: faltan STRAVA_CLIENT_ID o STRAVA_CLIENT_SECRET");
    return { error: "server_config" };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(STRAVA_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "refresh_token",
        refresh_token: row.refresh_token,
      }).toString(),
      signal: controller.signal,
    });
  } catch {
    return { error: "upstream" };
  } finally {
    clearTimeout(timeoutId);
  }

  if (!res.ok) {
    console.error(`strava: refresco respondió ${res.status}`); // solo el estado, nunca valores
    const latest = await readRow(admin, userId); // ¿otro proceso ya lo refrescó?
    if (latest && latest.refresh_token !== row.refresh_token) return { token: latest.access_token };
    if (res.status === 400 || res.status === 401) {
      await admin.from("strava_connections")
        .update({ status: "reauth_required", updated_at: new Date().toISOString() })
        .eq("user_id", userId);
      return { error: "reauth_required" };
    }
    return { error: "upstream" };
  }

  let data: { access_token?: string; refresh_token?: string; expires_at?: number } | null = null;
  try { data = await res.json(); } catch { /* respuesta inválida */ }
  if (!data?.access_token || !data.refresh_token || typeof data.expires_at !== "number") return { error: "upstream" };

  const { data: updated } = await admin
    .from("strava_connections")
    .update({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("refresh_token", row.refresh_token) // comparar-y-cambiar
    .select("user_id");
  if (!updated || updated.length === 0) {
    const latest = await readRow(admin, userId); // perdimos la carrera: usar el token del ganador
    return latest ? { token: latest.access_token } : { error: "not_connected" };
  }
  return { token: data.access_token };
}
