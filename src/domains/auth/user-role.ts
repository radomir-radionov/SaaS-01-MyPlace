import type { UserRole } from "@/domains/auth/schemas/user-profile";
import { readRoleFromUserMetadata } from "@/domains/auth/read-role-from-user-metadata";
import type { PublicUser } from "@/domains/auth/types/public-user";

export type { UserRole };

export function resolveUserRoleFromPublicUser(
  user: PublicUser | null | undefined,
): UserRole {
  if (!user) return "client";
  if (user.role) return user.role;
  return readRoleFromUserMetadata(user.user_metadata) ?? "client";
}

/** Client/owner account kind for profile settings (admin is not switchable). */
export function accountKindFromPublicUser(
  user: PublicUser | null | undefined,
): "client" | "owner" {
  return resolveUserRoleFromPublicUser(user) === "owner" ? "owner" : "client";
}

/** True when the sidebar should show owner routes such as My page. */
export function hasOwnerNavAccess(
  user: PublicUser | null | undefined,
): boolean {
  const role = resolveUserRoleFromPublicUser(user);
  return role === "owner";
}

/** True when the user can edit catalog (services/goods) somewhere. */
export function canEditCatalog(user: PublicUser | null | undefined): boolean {
  const role = resolveUserRoleFromPublicUser(user);
  return role === "owner" || role === "admin";
}

/**
 * Guests and signed-in client accounts share the browse shell (Home catalog, no overview).
 * Seller overview is shown for owners (and admins managing catalog).
 */
export function isBrowseShellUser(
  user: PublicUser | null | undefined,
  ownedBusinessCount = 0,
): boolean {
  if (!user) return true;
  const role = resolveUserRoleFromPublicUser(user);
  if (role === "client") return true;
  if (role === "owner" && ownedBusinessCount === 0) return true;
  return false;
}
