import { Buffer } from "node:buffer";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const globalForSb = globalThis as unknown as {
  supabaseAdmin?: SupabaseClient;
};

function jwtPayloadRole(key: string): string | undefined {
  const parts = key.split(".");
  if (parts.length < 2) return undefined;
  try {
    const json = JSON.parse(
      Buffer.from(parts[1]!, "base64url").toString("utf8"),
    ) as { role?: unknown };
    return typeof json.role === "string" ? json.role : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Service-role Supabase client for Route Handlers and domain `server/` only.
 * Env: `SUPABASE_URL` + `SUPABASE_SECRET_KEY` (legacy: `SUPABASE_SERVICE_ROLE_KEY`).
 * Returns `null` when env is missing so the app can fall back to in-memory demo data.
 * If the key is a Supabase JWT whose `role` is not `service_role` (e.g. anon/publishable
 * was pasted by mistake), returns `null` and logs a warning — otherwise PostgREST returns
 * `permission denied for table …` on direct table access.
 * Only successful clients are cached; missing env is re-checked on each call.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return null;
  }
  const role = jwtPayloadRole(key);
  if (role !== undefined && role !== "service_role") {
    globalForSb.supabaseAdmin = undefined;
    console.warn(
      `[supabase] Server key JWT role is "${role}", not "service_role". ` +
        "Use the service_role secret from Project Settings → API (not the anon or publishable key). " +
        "Falling back to in-memory demo data for domain server queries.",
    );
    return null;
  }
  if (globalForSb.supabaseAdmin) {
    return globalForSb.supabaseAdmin;
  }
  globalForSb.supabaseAdmin = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return globalForSb.supabaseAdmin;
}
