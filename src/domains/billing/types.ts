import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";

export const billingPeriods = ["monthly", "annual"] as const;
export type BillingPeriod = (typeof billingPeriods)[number];

export type BillingSyncInput = Readonly<{
  userId: string;
  bepaidCustomerId: string | null;
  bepaidSubscriptionId: string | null;
  bepaidSubscriptionState: string | null;
  bepaidPlanId: string | null;
  bepaidActiveTo: string | null;
  subscriptionTier: SubscriptionTier;
}>;
