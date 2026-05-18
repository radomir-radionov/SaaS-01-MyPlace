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

/** True when the user can edit catalog (services/products) somewhere. */
export function canEditCatalog(user: PublicUser | null | undefined): boolean {
  const role = resolveUserRoleFromPublicUser(user);
  return role === "owner" || role === "admin";
}

/** True when the seller overview dashboard is available. */
export function hasSellerOverviewAccess(
  user: PublicUser | null | undefined,
): boolean {
  const role = resolveUserRoleFromPublicUser(user);
  return role === "owner" || role === "admin";
}

/**
 * Guests, clients, and owners share the browse shell (catalog search home).
 * Admins use the seller overview shell.
 */
export function isBrowseShellUser(
  user: PublicUser | null | undefined,
): boolean {
  if (!user) return true;
  const role = resolveUserRoleFromPublicUser(user);
  return role === "client" || role === "owner";
}
