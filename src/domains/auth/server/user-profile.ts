import type {
  SubscriptionTier,
  UserProfile,
  UserRole,
} from "@/domains/auth/schemas/user-profile";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

import { readRoleFromUserMetadata } from "@/domains/auth/read-role-from-user-metadata";

export { readRoleFromUserMetadata };

type ProfileRowDb = {
  user_id: string;
  role: UserRole;
  subscription_tier: SubscriptionTier;
  bepaid_customer_id: string | null;
  bepaid_subscription_id: string | null;
  bepaid_subscription_state: string | null;
  bepaid_plan_id: string | null;
  bepaid_active_to: string | null;
  created_at: string;
  updated_at: string;
};

const demoProfiles = new Map<string, UserProfile>();

function mapRow(row: ProfileRowDb): UserProfile {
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

const PROFILE_SELECT =
  "user_id, role, subscription_tier, bepaid_customer_id, bepaid_subscription_id, bepaid_subscription_state, bepaid_plan_id, bepaid_active_to, created_at, updated_at";

export async function getUserProfile(
  userId: string,
): Promise<UserProfile | null> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoProfiles.get(userId) ?? null;
  }
  const { data, error } = await sb
    .from("profiles")
    .select(PROFILE_SELECT)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return mapRow(data as ProfileRowDb);
}

export async function upsertUserProfile(
  userId: string,
  role: UserRole,
  subscriptionTier: SubscriptionTier = "free",
): Promise<UserProfile> {
  const now = new Date().toISOString();
  const sb = getSupabaseAdmin();
  if (!sb) {
    const existing = demoProfiles.get(userId);
    const profile: UserProfile = {
      userId,
      role,
      subscriptionTier,
      bepaidCustomerId: existing?.bepaidCustomerId ?? null,
      bepaidSubscriptionId: existing?.bepaidSubscriptionId ?? null,
      bepaidSubscriptionState: existing?.bepaidSubscriptionState ?? null,
      bepaidPlanId: existing?.bepaidPlanId ?? null,
      bepaidActiveTo: existing?.bepaidActiveTo ?? null,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    demoProfiles.set(userId, profile);
    return profile;
  }
  const { data, error } = await sb
    .from("profiles")
    .upsert(
      {
        user_id: userId,
        role,
        subscription_tier: subscriptionTier,
        updated_at: now,
      },
      { onConflict: "user_id" },
    )
    .select(PROFILE_SELECT)
    .single();
  if (error) throw new Error(error.message);
  return mapRow(data as ProfileRowDb);
}

export async function getOrCreateUserProfile(
  userId: string,
  fallbackRole: UserRole = "client",
): Promise<UserProfile> {
  const existing = await getUserProfile(userId);
  if (existing) return existing;
  return upsertUserProfile(userId, fallbackRole);
}
