import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import type { UserProfile } from "@/domains/auth/schemas/user-profile";
import type { BepaidSubscription } from "@/domains/billing/server/bepaid-client";
import {
  getBillingProfileByBepaidCustomerId,
  getBillingProfileByBepaidSubscriptionId,
  syncBillingProfile,
} from "@/domains/billing/server/profile-billing";
import { resolveOwnerProBillingPeriod } from "@/domains/billing/server/bepaid-config";

const ACTIVE_BEPAID_STATES = new Set(["active", "trial"]);

function planIdFromSubscription(
  subscription: BepaidSubscription,
): string | null {
  return subscription.plan?.id ?? null;
}

function customerIdFromSubscription(
  subscription: BepaidSubscription,
): string | null {
  return subscription.customer?.id ?? null;
}

function subscriptionTierForBepaidState(
  state: string,
  planId: string | null,
): SubscriptionTier {
  const isConfiguredProPlan = resolveOwnerProBillingPeriod(planId) != null;
  if (!isConfiguredProPlan) return "free";
  return ACTIVE_BEPAID_STATES.has(state) ? "pro" : "free";
}

function userIdFromAdditionalData(
  additionalData: Record<string, unknown> | null | undefined,
): string | null {
  const userId = additionalData?.userId;
  return typeof userId === "string" && userId.trim() ? userId : null;
}

async function userIdForSubscription(
  subscription: BepaidSubscription,
  explicitUserId?: string | null,
): Promise<string | null> {
  if (explicitUserId) return explicitUserId;

  const metadataUserId = userIdFromAdditionalData(subscription.additional_data);
  if (metadataUserId) return metadataUserId;

  const bySubscription = await getBillingProfileByBepaidSubscriptionId(
    subscription.id,
  );
  if (bySubscription) return bySubscription.userId;

  const customerId = customerIdFromSubscription(subscription);
  if (!customerId) return null;

  const byCustomer = await getBillingProfileByBepaidCustomerId(customerId);
  return byCustomer?.userId ?? null;
}

export async function syncBepaidSubscription(
  subscription: BepaidSubscription,
  explicitUserId?: string | null,
): Promise<UserProfile | null> {
  const userId = await userIdForSubscription(subscription, explicitUserId);
  if (!userId) return null;

  const planId = planIdFromSubscription(subscription);
  return syncBillingProfile({
    userId,
    bepaidCustomerId: customerIdFromSubscription(subscription),
    bepaidSubscriptionId: subscription.id,
    bepaidSubscriptionState: subscription.state,
    bepaidPlanId: planId,
    bepaidActiveTo: subscription.active_to ?? null,
    subscriptionTier: subscriptionTierForBepaidState(subscription.state, planId),
  });
}
