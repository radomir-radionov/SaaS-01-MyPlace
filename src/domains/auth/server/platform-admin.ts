import type { User } from "@supabase/supabase-js";

/**
 * Platform operators (developers / internal staff). Set in Supabase Dashboard:
 * Authentication → Users → pick user → User Metadata (raw_app_metadata) →
 * add `platform_admin`: `true` (boolean). Never grant from public sign-up.
 */
export function isPlatformAdminUser(
  user: Pick<User, "app_metadata"> | null | undefined,
): boolean {
  if (!user?.app_metadata) return false;
  const v = user.app_metadata.platform_admin;
  return v === true || v === "true";
}
