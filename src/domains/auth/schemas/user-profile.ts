import { z } from "zod";

export const userRoles = ["client", "owner", "admin"] as const;
export type UserRole = (typeof userRoles)[number];
export const userRoleSchema = z.enum(userRoles);

export const subscriptionTiers = ["free", "pro", "pro_plus"] as const;
export type SubscriptionTier = (typeof subscriptionTiers)[number];
export const subscriptionTierSchema = z.enum(subscriptionTiers);

export type UserProfile = {
  userId: string;
  role: UserRole;
  subscriptionTier: SubscriptionTier;
  bepaidCustomerId?: string | null;
  bepaidSubscriptionId?: string | null;
  bepaidSubscriptionState?: string | null;
  bepaidPlanId?: string | null;
  bepaidActiveTo?: string | null;
  createdAt: string;
  updatedAt: string;
};

/** Sign-up maps account kind to profile role (admin is assigned manually). */
export function accountKindToUserRole(
  accountKind: "client" | "owner",
): UserRole {
  return accountKind === "owner" ? "owner" : "client";
}
