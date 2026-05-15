import type {
  SubscriptionTier,
  UserProfile,
  UserRole,
} from "@/domains/auth/schemas/user-profile";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

import { ACCOUNT_KIND_USER_METADATA_KEY } from "./user-profile-keys";

type ProfileRowDb = {
  user_id: string;
  role: UserRole;
  subscription_tier: SubscriptionTier;
  created_at: string;
  updated_at: string;
};

const demoProfiles = new Map<string, UserProfile>();

function mapRow(row: ProfileRowDb): UserProfile {
  return {
    userId: row.user_id,
    role: row.role,
    subscriptionTier: row.subscription_tier,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function readRoleFromUserMetadata(
  userMetadata: Record<string, unknown> | undefined,
): UserRole | null {
  const raw = userMetadata?.[ACCOUNT_KIND_USER_METADATA_KEY];
  if (raw === "client" || raw === "customer") return "client";
  if (raw === "owner" || raw === "team_staff") return "owner";
  return null;
}

export async function getUserProfile(
  userId: string,
): Promise<UserProfile | null> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoProfiles.get(userId) ?? null;
  }
  const { data, error } = await sb
    .from("profiles")
    .select("user_id, role, subscription_tier, created_at, updated_at")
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
    .select("user_id, role, subscription_tier, created_at, updated_at")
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
