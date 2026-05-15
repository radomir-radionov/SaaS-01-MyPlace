import type { User } from "@supabase/supabase-js";

import type { UserProfile } from "@/domains/auth/schemas/user-profile";
import { isPlatformAdminUser } from "@/domains/auth/server/platform-admin";
import { readRoleFromUserMetadata } from "@/domains/auth/server/user-profile";

export function toPublicUser(
  user: User,
  profile?: UserProfile | null,
): {
  id: string;
  email: string | undefined;
  user_metadata: Record<string, unknown>;
  created_at: string;
  role: UserProfile["role"];
  subscriptionTier: UserProfile["subscriptionTier"];
  isPlatformAdmin?: true;
} {
  const role =
    profile?.role ??
    readRoleFromUserMetadata(user.user_metadata) ??
    "client";
  const subscriptionTier = profile?.subscriptionTier ?? "free";
  const base = {
    id: user.id,
    email: user.email,
    user_metadata: user.user_metadata ?? {},
    created_at: user.created_at,
    role,
    subscriptionTier,
  };
  return isPlatformAdminUser(user)
    ? { ...base, isPlatformAdmin: true as const }
    : base;
}
