import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const globalForSb = globalThis as unknown as {
  supabaseAdmin?: SupabaseClient;
};

/**
 * Service-role Supabase client for Route Handlers and domain `server/` only.
 * Env: `SUPABASE_URL` + `SUPABASE_SECRET_KEY` (legacy: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
 * Returns `null` when env is missing so the app can fall back to in-memory demo data.
 * Only successful clients are cached; missing env is re-checked on each call.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (globalForSb.supabaseAdmin) {
    return globalForSb.supabaseAdmin;
  }
  const url =
    process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY ??
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return null;
  }
  globalForSb.supabaseAdmin = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return globalForSb.supabaseAdmin;
}
