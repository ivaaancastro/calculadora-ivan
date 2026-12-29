// Utilidades comunes de las Edge Functions de Strava: CORS, respuestas JSON y usuario.
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

// Origen de la app de iOS (Capacitor): siempre permitido, además de ALLOWED_ORIGIN.
const NATIVE_APP_ORIGIN = "capacitor://localhost";

export function allowedOrigin(requestOrigin: string | null): string {
  if (requestOrigin === NATIVE_APP_ORIGIN) return requestOrigin;
  const env = (Deno.env.get("ALLOWED_ORIGIN") ?? "").split(",").map((o) => o.trim()).filter(Boolean);
  if (env.length === 0) return requestOrigin ?? "http://localhost:5173";
  return requestOrigin && env.includes(requestOrigin) ? requestOrigin : env[0];
}

export const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
});

export const json = (body: unknown, status: number, origin: string) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });

/** Cliente con la service role (la inyecta Supabase; no es un secreto del proyecto). */
export const adminClient = (): SupabaseClient =>
  createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
    auth: { persistSession: false },
  });

/** Usuario del JWT de la petición (segunda comprobación tras la del gateway). */
export async function authUser(req: Request): Promise<{ id: string } | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const client = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error } = await client.auth.getUser();
  return error || !user ? null : { id: user.id };
}
