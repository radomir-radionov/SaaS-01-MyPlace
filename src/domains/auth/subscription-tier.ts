import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import type { PublicUser } from "@/domains/auth/types/public-user";

export type { SubscriptionTier };

export function resolveSubscriptionTier(
  user: PublicUser | null | undefined,
): SubscriptionTier {
  return user?.subscriptionTier ?? "free";
}
