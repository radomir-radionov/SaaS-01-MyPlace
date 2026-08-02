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

/** True when the signed-in profile is banned from writes. */
export function isBannedUser(user: PublicUser | null | undefined): boolean {
  return user?.status === "banned";
}

/** True when the sidebar should show owner routes such as My page. */
export function hasOwnerNavAccess(
  user: PublicUser | null | undefined,
): boolean {
  if (isBannedUser(user)) return false;
  const role = resolveUserRoleFromPublicUser(user);
  return role === "owner";
}

/** True when the user can edit catalog (services/products) somewhere. */
export function canEditCatalog(user: PublicUser | null | undefined): boolean {
  if (isBannedUser(user)) return false;
  const role = resolveUserRoleFromPublicUser(user);
  return role === "owner" || role === "admin";
}

/**
 * Guests, clients, owners, and admins share the browse shell (catalog search home).
 */
export function isBrowseShellUser(
  user: PublicUser | null | undefined,
): boolean {
  if (!user) return true;
  const role = resolveUserRoleFromPublicUser(user);
  return role === "client" || role === "owner" || role === "admin";
}

/** True when the signed-out visitor — do not use `resolveUserRoleFromPublicUser` for guest checks (it defaults to client). */
export function isGuestUser(
  user: PublicUser | null | undefined,
): user is null | undefined {
  return user == null;
}

/** Pricing / monetization page — legacy `client` profiles are redirected; owners/admins/guests may view. */
export function canAccessPricing(
  user: PublicUser | null | undefined,
): boolean {
  if (user == null) return true;
  return resolveUserRoleFromPublicUser(user) !== "client";
}
