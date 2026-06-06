import { cookies } from "next/headers";

import { accountKindToUserRole } from "@/domains/auth/schemas/user-profile";
import { updateProfileSchema } from "@/domains/auth/schemas/profile";
import { getSessionUser } from "@/domains/auth/server/get-session-user";
import {
  USER_METADATA_DISPLAY_NAME,
  USER_METADATA_FIRST_NAME,
  USER_METADATA_LAST_NAME,
  updateAuthUserMetadata,
  updateAuthUserProfileMetadata,
} from "@/domains/auth/server/profile-metadata";
import { toPublicUser } from "@/domains/auth/server/public-user";
import { ACCOUNT_KIND_USER_METADATA_KEY } from "@/domains/auth/server/user-profile-keys";
import {
  getOrCreateUserProfile,
  readRoleFromUserMetadata,
  upsertUserProfile,
} from "@/domains/auth/server/user-profile";
import { syncActivePagesForSubscriptionTier } from "@/domains/business/server/page-active";
import { createClient } from "@/shared/lib/supabase/auth/server";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }

  let authUser = user;

  if (parsed.data.name !== undefined) {
    const displayName = parsed.data.name.trim();
    const result = await updateAuthUserProfileMetadata(supabase, authUser, {
      [USER_METADATA_DISPLAY_NAME]: displayName,
      [USER_METADATA_FIRST_NAME]: "",
      [USER_METADATA_LAST_NAME]: "",
    });
    if ("error" in result) {
      return Response.json({ error: result.error }, { status: 400 });
    }
    authUser = result.user;
  }

  if (parsed.data.accountKind !== undefined) {
    const existingProfile = await getOrCreateUserProfile(
      authUser.id,
      readRoleFromUserMetadata(authUser.user_metadata) ?? "client",
    );
    const result = await updateAuthUserMetadata(supabase, authUser, {
      [ACCOUNT_KIND_USER_METADATA_KEY]: parsed.data.accountKind,
    });
    if ("error" in result) {
      return Response.json({ error: result.error }, { status: 400 });
    }
    authUser = result.user;
    try {
      await upsertUserProfile(
        authUser.id,
        accountKindToUserRole(parsed.data.accountKind),
        existingProfile.subscriptionTier,
      );
    } catch (profileError) {
      console.error("[profile] Failed to update account kind:", profileError);
      return Response.json(
        { error: "Could not update account type" },
        { status: 500 },
      );
    }
  }

  if (parsed.data.subscriptionTier !== undefined) {
    const profileRow = await getOrCreateUserProfile(
      authUser.id,
      readRoleFromUserMetadata(authUser.user_metadata) ?? "client",
    );
    if (profileRow.role !== "owner") {
      return Response.json(
        { error: "Only owner accounts can change subscription plans" },
        { status: 403 },
      );
    }
    try {
      await upsertUserProfile(authUser.id, profileRow.role, parsed.data.subscriptionTier);
      await syncActivePagesForSubscriptionTier(
        authUser.id,
        parsed.data.subscriptionTier,
      );
    } catch (profileError) {
      console.error("[profile] Failed to update subscription tier:", profileError);
      return Response.json(
        { error: "Could not update subscription" },
        { status: 500 },
      );
    }
  }

  const profile = await getOrCreateUserProfile(
    authUser.id,
    readRoleFromUserMetadata(authUser.user_metadata) ?? "client",
  );

  return Response.json({ user: toPublicUser(authUser, profile) });
}
