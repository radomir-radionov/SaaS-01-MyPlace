import { cookies } from "next/headers";

import { resolvePublicSessionUserForSnapshot } from "@/domains/auth/server/resolve-public-session-user";
import type { ServerAuthSnapshot } from "@/domains/auth/types/server-auth-snapshot";
import { hasSupabaseAuthCookies } from "@/shared/i18n/auth-paths";

function guestAuthSnapshot(): ServerAuthSnapshot {
  return { user: null, resolvedAtMs: Date.now() };
}

/**
 * Resolves session for RSC nav hydration only when Supabase auth cookies exist.
 * Mirrors proxy behavior: anonymous traffic skips `getUser()` (SEO/crawler fast path).
 */
export async function getOptionalAuthSnapshot(): Promise<ServerAuthSnapshot> {
  const cookieStore = await cookies();
  const hasAuthCookies = hasSupabaseAuthCookies({
    cookies: { getAll: () => cookieStore.getAll() },
  });

  if (!hasAuthCookies) {
    return guestAuthSnapshot();
  }

  const user = await resolvePublicSessionUserForSnapshot();
  return { user, resolvedAtMs: Date.now() };
}

/** Always resolves session — use on routes that require auth anyway. */
export async function getServerAuthSnapshot(): Promise<ServerAuthSnapshot> {
  const user = await resolvePublicSessionUserForSnapshot();
  return { user, resolvedAtMs: Date.now() };
}
