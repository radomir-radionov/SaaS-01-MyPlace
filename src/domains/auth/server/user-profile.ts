import type {
  ProfileStatus,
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
  status: ProfileStatus;
  created_at: string;
  updated_at: string;
};

const demoProfiles = new Map<string, UserProfile>();

function mapRow(row: ProfileRowDb): UserProfile {
  return {
    userId: row.user_id,
    role: row.role,
    subscriptionTier: row.subscription_tier,
    status: row.status ?? "active",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const PROFILE_SELECT =
  "user_id, role, subscription_tier, status, created_at, updated_at";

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
      status: existing?.status ?? "active",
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

export async function updateProfileStatus(
  userId: string,
  status: ProfileStatus,
): Promise<UserProfile> {
  const now = new Date().toISOString();
  const sb = getSupabaseAdmin();
  if (!sb) {
    const existing = demoProfiles.get(userId);
    if (!existing) {
      throw new Error("Profile not found");
    }
    const profile: UserProfile = {
      ...existing,
      status,
      updatedAt: now,
    };
    demoProfiles.set(userId, profile);
    return profile;
  }

  const { data, error } = await sb
    .from("profiles")
    .update({ status, updated_at: now })
    .eq("user_id", userId)
    .select(PROFILE_SELECT)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Profile not found");
  return mapRow(data as ProfileRowDb);
}
