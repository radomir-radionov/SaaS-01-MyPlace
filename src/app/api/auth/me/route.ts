import { cookies } from "next/headers";

import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { syncOAuthDisplayNameIfMissing } from "@/domains/auth/server/profile-metadata";
import { toPublicUser } from "@/domains/auth/server/public-user";
import {
  getOrCreateUserProfile,
  readRoleFromUserMetadata,
} from "@/domains/auth/server/user-profile";
import { createClient } from "@/shared/lib/supabase/auth/server";

export const runtime = "nodejs";

export async function GET() {
  let user = await getSessionUser();
  if (!user) {
    return Response.json({ user: null });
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
    console.error("[auth/me] syncOAuthDisplayNameIfMissing failed:", syncError);
  }

  const fallbackRole =
    readRoleFromUserMetadata(user.user_metadata) ?? "client";
  const profile = await getOrCreateUserProfile(user.id, fallbackRole);
  return Response.json({ user: toPublicUser(user, profile) });
}
