import type { UserRole } from "@/domains/auth/schemas/user-profile";
import { ACCOUNT_KIND_USER_METADATA_KEY } from "@/domains/auth/server/user-profile-keys";

export function readRoleFromUserMetadata(
  userMetadata: Record<string, unknown> | undefined,
): UserRole | null {
  const raw = userMetadata?.[ACCOUNT_KIND_USER_METADATA_KEY];
  if (raw === "client" || raw === "customer") return "client";
  if (raw === "owner" || raw === "team_staff") return "owner";
  return null;
}
