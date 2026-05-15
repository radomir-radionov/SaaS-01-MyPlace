import type { SupabaseClient } from "@supabase/supabase-js";
import type { User } from "@supabase/supabase-js";

import {
  USER_METADATA_AVATAR_URL,
  USER_METADATA_DISPLAY_NAME,
  USER_METADATA_FIRST_NAME,
  USER_METADATA_LAST_NAME,
} from "@/domains/auth/profile-metadata-keys";

export {
  AVATAR_STORAGE_BUCKET,
  USER_METADATA_AVATAR_URL,
  USER_METADATA_DISPLAY_NAME,
  USER_METADATA_FIRST_NAME,
  USER_METADATA_LAST_NAME,
} from "@/domains/auth/profile-metadata-keys";

const PROFILE_STRING_KEYS = [
  USER_METADATA_DISPLAY_NAME,
  USER_METADATA_FIRST_NAME,
  USER_METADATA_LAST_NAME,
  USER_METADATA_AVATAR_URL,
] as const;

export function mergeProfileUserMetadata(
  existing: Record<string, unknown>,
  patch: Partial<
    Record<
      (typeof PROFILE_STRING_KEYS)[number],
      string | undefined
    >
  >,
): Record<string, unknown> {
  const next: Record<string, unknown> = { ...existing };
  for (const key of PROFILE_STRING_KEYS) {
    if (Object.prototype.hasOwnProperty.call(patch, key)) {
      const v = patch[key];
      if (v === undefined) continue;
      next[key] = v;
    }
  }
  return next;
}

export async function updateAuthUserProfileMetadata(
  supabase: SupabaseClient,
  user: User,
  patch: Partial<
    Record<
      (typeof PROFILE_STRING_KEYS)[number],
      string | undefined
    >
  >,
): Promise<{ user: User } | { error: string }> {
  const merged = mergeProfileUserMetadata(user.user_metadata ?? {}, patch);
  const { data, error } = await supabase.auth.updateUser({ data: merged });
  if (error || !data.user) {
    return { error: error?.message ?? "Could not update profile" };
  }
  return { user: data.user };
}

export async function updateAuthUserMetadata(
  supabase: SupabaseClient,
  user: User,
  patch: Record<string, unknown>,
): Promise<{ user: User } | { error: string }> {
  const merged = { ...(user.user_metadata ?? {}), ...patch };
  const { data, error } = await supabase.auth.updateUser({ data: merged });
  if (error || !data.user) {
    return { error: error?.message ?? "Could not update profile" };
  }
  return { user: data.user };
}
