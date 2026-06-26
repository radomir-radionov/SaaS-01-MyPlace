import { cache } from "react";
import { cookies } from "next/headers";

import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { syncOAuthDisplayNameIfMissing } from "@/domains/auth/server/profile-metadata";
import { toPublicUser } from "@/domains/auth/server/public-user";
import {
  getOrCreateUserProfile,
  getUserProfile,
  readRoleFromUserMetadata,
} from "@/domains/auth/server/user-profile";
import type { PublicUser } from "@/domains/auth/types/public-user";
import { createClient } from "@/shared/lib/supabase/auth/server";

/**
 * Fast read-only path for RSC hydration (layout snapshot).
 * Skips OAuth metadata sync and profile upsert — those run on GET /api/auth/me.
 */
export const resolvePublicSessionUserForSnapshot = cache(
  async (): Promise<PublicUser | null> => {
    const user = await getSessionUser();
    if (!user) {
      return null;
    }

    const profile = await getUserProfile(user.id);
    return toPublicUser(user, profile);
  },
);

/** Full session resolution for GET /api/auth/me (sync + profile ensure). */
export const resolvePublicSessionUser = cache(
  async (): Promise<PublicUser | null> => {
    let user = await getSessionUser();
    if (!user) {
      return null;
    }

    try {
      const cookieStore = await cookies();
      const supabase = createClient(cookieStore);
      await syncOAuthDisplayNameIfMissing(supabase, user);
      const {
        data: { user: refreshed },
      } = await supabase.auth.getUser();
      if (refreshed) user = refreshed;
    } catch (syncError) {
      console.error("[auth] syncOAuthDisplayNameIfMissing failed:", syncError);
    }

    const fallbackRole =
      readRoleFromUserMetadata(user.user_metadata) ?? "client";
    const profile = await getOrCreateUserProfile(user.id, fallbackRole);
    return toPublicUser(user, profile);
  },
);
