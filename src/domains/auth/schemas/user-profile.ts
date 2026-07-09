import { z } from "zod";

export const userRoles = ["client", "owner", "admin"] as const;
export type UserRole = (typeof userRoles)[number];
export const userRoleSchema = z.enum(userRoles);

export const subscriptionTiers = ["free", "pro", "pro_plus"] as const;
export type SubscriptionTier = (typeof subscriptionTiers)[number];
export const subscriptionTierSchema = z.enum(subscriptionTiers);

export const profileStatuses = ["active", "banned", "warning"] as const;
export type ProfileStatus = (typeof profileStatuses)[number];
export const profileStatusSchema = z.enum(profileStatuses);

/** Internal DB profile row — subscription tier column remains but is unused by the app. */
export type UserProfile = {
  userId: string;
  role: UserRole;
  subscriptionTier: SubscriptionTier;
  status: ProfileStatus;
  createdAt: string;
  updatedAt: string;
};

/** Sign-up maps account kind to profile role (admin is assigned manually). */
export function accountKindToUserRole(
  accountKind: "client" | "owner",
): UserRole {
  return accountKind === "owner" ? "owner" : "client";
}
