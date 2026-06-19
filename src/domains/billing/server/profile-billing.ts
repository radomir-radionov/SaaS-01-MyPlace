import type { UserProfile } from "@/domains/auth/schemas/user-profile";
import type { BillingSyncInput } from "@/domains/billing/types";
import { syncActivePagesForSubscriptionTier } from "@/domains/business/server/page-active";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

type ProfileBillingRow = {
  user_id: string;
  role: UserProfile["role"];
  subscription_tier: UserProfile["subscriptionTier"];
  bepaid_customer_id: string | null;
  bepaid_subscription_id: string | null;
  bepaid_subscription_state: string | null;
  bepaid_plan_id: string | null;
  bepaid_active_to: string | null;
  created_at: string;
  updated_at: string;
};

const PROFILE_SELECT =
  "user_id, role, subscription_tier, bepaid_customer_id, bepaid_subscription_id, bepaid_subscription_state, bepaid_plan_id, bepaid_active_to, created_at, updated_at";

export class BillingPersistenceError extends Error {
  constructor(message = "Billing persistence is not configured") {
    super(message);
    this.name = "BillingPersistenceError";
  }
}

function mapRow(row: ProfileBillingRow): UserProfile {
  return {
    userId: row.user_id,
    role: row.role,
    subscriptionTier: row.subscription_tier,
    bepaidCustomerId: row.bepaid_customer_id,
    bepaidSubscriptionId: row.bepaid_subscription_id,
    bepaidSubscriptionState: row.bepaid_subscription_state,
    bepaidPlanId: row.bepaid_plan_id,
    bepaidActiveTo: row.bepaid_active_to,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getBillingProfileByBepaidCustomerId(
  bepaidCustomerId: string,
): Promise<UserProfile | null> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new BillingPersistenceError();

  const { data, error } = await sb
    .from("profiles")
    .select(PROFILE_SELECT)
    .eq("bepaid_customer_id", bepaidCustomerId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapRow(data as ProfileBillingRow) : null;
}

export async function getBillingProfileByBepaidSubscriptionId(
  bepaidSubscriptionId: string,
): Promise<UserProfile | null> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new BillingPersistenceError();

  const { data, error } = await sb
    .from("profiles")
    .select(PROFILE_SELECT)
    .eq("bepaid_subscription_id", bepaidSubscriptionId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapRow(data as ProfileBillingRow) : null;
}

export async function attachBepaidCustomerToProfile(
  userId: string,
  bepaidCustomerId: string,
): Promise<UserProfile> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new BillingPersistenceError();

  const { data, error } = await sb
    .from("profiles")
    .update({
      bepaid_customer_id: bepaidCustomerId,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .select(PROFILE_SELECT)
    .single();
  if (error) throw new Error(error.message);
  return mapRow(data as ProfileBillingRow);
}

export async function syncBillingProfile(
  input: BillingSyncInput,
): Promise<UserProfile> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new BillingPersistenceError();

  const { data, error } = await sb
    .from("profiles")
    .update({
      subscription_tier: input.subscriptionTier,
      bepaid_customer_id: input.bepaidCustomerId,
      bepaid_subscription_id: input.bepaidSubscriptionId,
      bepaid_subscription_state: input.bepaidSubscriptionState,
      bepaid_plan_id: input.bepaidPlanId,
      bepaid_active_to: input.bepaidActiveTo,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", input.userId)
    .select(PROFILE_SELECT)
    .single();
  if (error) throw new Error(error.message);

  await syncActivePagesForSubscriptionTier(input.userId, input.subscriptionTier);
  return mapRow(data as ProfileBillingRow);
}
