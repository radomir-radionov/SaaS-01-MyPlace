import type { UserRole } from "@/domains/auth/schemas/user-profile";
import { readRoleFromUserMetadata } from "@/domains/auth/read-role-from-user-metadata";
import type { PublicUser } from "@/domains/auth/types/public-user";
import { isOwnerProTier } from "@/domains/auth/owner-subscription-limits";
import { resolveSubscriptionTier } from "@/domains/auth/subscription-tier";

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

/** Seller overview dashboard — Pro owners and platform admins. */
export function canAccessOwnerOverview(
  user: PublicUser | null | undefined,
): boolean {
  if (user == null) return false;
  if (user.role === "admin") return true;
  if (user.role !== "owner") return false;
  return isOwnerProTier(resolveSubscriptionTier(user));
}

/** @deprecated Use canAccessOwnerOverview for tier-gated overview; kept for admin shell. */
export function hasSellerOverviewAccess(
  user: PublicUser | null | undefined,
): boolean {
  return canAccessOwnerOverview(user);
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

/** Signed-out visitor — do not use `resolveUserRoleFromPublicUser` for guest checks (it defaults to client). */
export function isGuestUser(
  user: PublicUser | null | undefined,
): user is null | undefined {
  return user == null;
}

/** Post a review on a business (signed-in client or owner). */
export function canSubmitReview(
  user: PublicUser | null | undefined,
): boolean {
  if (user == null) return false;
  return user.role === "client" || user.role === "owner";
}

/** Follow a seller/business page (signed-in client or owner). */
export function canFollowBusiness(
  user: PublicUser | null | undefined,
): boolean {
  if (user == null) return false;
  return user.role === "client" || user.role === "owner";
}

/** Add catalog items to favorites (signed-in client or owner shopper). */
export function canAddToFavorites(
  user: PublicUser | null | undefined,
): boolean {
  if (user == null) return false;
  return user.role === "client" || user.role === "owner";
}

/** Add catalog items to active requests (signed-in client or owner shopper). */
export function canAddToRequest(
  user: PublicUser | null | undefined,
): boolean {
  if (user == null) return false;
  return user.role === "client" || user.role === "owner";
}

/** Start or continue a message thread with a business (signed-in client or owner). */
export function canSendMessage(
  user: PublicUser | null | undefined,
): boolean {
  if (user == null) return false;
  return user.role === "client" || user.role === "owner";
}

/** Open the Messages inbox (signed-in client or owner). */
export function canAccessMessages(
  user: PublicUser | null | undefined,
): boolean {
  if (user == null) return false;
  return user.role === "client" || user.role === "owner";
}

/** Change subscription plan on pricing / profile (signed-in owner only). */
export function canSubscribe(
  user: PublicUser | null | undefined,
): boolean {
  return user != null && user.role === "owner";
}

/** Pricing page and nav — clients use free features only; owners/admins/guests may view seller pricing. */
export function canAccessPricing(
  user: PublicUser | null | undefined,
): boolean {
  if (user == null) return true;
  return resolveUserRoleFromPublicUser(user) !== "client";
}

/** Account has a `profiles.subscription_tier` row (client and owner; not guest/admin). */
export function hasSubscriptionProduct(
  user: PublicUser | null | undefined,
): boolean {
  return user != null && (user.role === "client" || user.role === "owner");
}
