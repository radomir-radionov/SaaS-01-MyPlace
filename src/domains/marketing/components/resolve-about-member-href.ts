import {
  hasOwnerNavAccess,
  hasSellerOverviewAccess,
} from "@/domains/auth/user-role";
import type {PublicUser} from "@/domains/auth/types/public-user";

/** Workspace link for signed-in owners on the About page (matches dashboard nav intent). */
export function resolveAboutMemberPrimaryHref(
  user: PublicUser | null | undefined,
  ownedBusinessCount: number,
): "/pages" | "/overview" | "/profile" {
  if (user == null) return "/profile";
  if (hasOwnerNavAccess(user) && ownedBusinessCount > 0) return "/pages";
  if (hasSellerOverviewAccess(user)) return "/overview";
  return "/profile";
}
