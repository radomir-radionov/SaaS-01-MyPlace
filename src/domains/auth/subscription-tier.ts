import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import type { PublicUser } from "@/domains/auth/types/public-user";

type SubscriptionTierLabels = Readonly<{
  free: string;
  pro: string;
  pro_plus: string;
}>;

export type { SubscriptionTier };

export function resolveSubscriptionTier(
  user: PublicUser | null | undefined,
): SubscriptionTier {
  return user?.subscriptionTier ?? "free";
}

export function formatSubscriptionTierLabel(
  tier: SubscriptionTier,
  labels: SubscriptionTierLabels,
): string {
  switch (tier) {
    case "pro":
      return labels.pro;
    case "pro_plus":
      return labels.pro_plus;
    default:
      return labels.free;
  }
}
