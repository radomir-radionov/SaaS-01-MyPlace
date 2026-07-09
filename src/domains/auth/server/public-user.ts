import type { User } from "@supabase/supabase-js";

import type { UserProfile } from "@/domains/auth/schemas/user-profile";
import { isPlatformAdminUser } from "@/domains/auth/server/platform-admin";
import { readRoleFromUserMetadata } from "@/domains/auth/server/user-profile";
import type { PublicUser } from "@/domains/auth/types/public-user";

export function toPublicUser(
  user: User,
  profile?: UserProfile | null,
): PublicUser {
  const role =
    profile?.role ??
    readRoleFromUserMetadata(user.user_metadata) ??
    "client";
  const base: PublicUser = {
    id: user.id,
    email: user.email,
    user_metadata: user.user_metadata ?? {},
    created_at: user.created_at,
    role,
    status: profile?.status ?? "active",
  };
  return isPlatformAdminUser(user)
    ? { ...base, isPlatformAdmin: true }
    : base;
}
