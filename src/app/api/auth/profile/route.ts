import { cookies } from "next/headers";

import { accountKindToUserRole } from "@/domains/auth/schemas/user-profile";
import { updateProfileSchema } from "@/domains/auth/schemas/profile";
import {
  PROFILE_BANNED_CODE,
  assertProfileNotBanned,
} from "@/app/api/_lib/business-access-auth";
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
import { createClient } from "@/shared/lib/supabase/auth/server";
import {
  assertTextAllowed,
  contentModerationErrorResponse,
} from "@/shared/lib/moderation";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return Response.json({ error: "Not authenticated" }, { status: 401 });
    }

    const ban = await assertProfileNotBanned(sessionUser.id);
    if (!ban.ok) {
      const body = (await ban.response.json()) as {
        error?: string;
        code?: string;
      };
      return Response.json(
        {
          error: body.error ?? "Your account is banned.",
          code: body.code ?? PROFILE_BANNED_CODE,
        },
        { status: 403 },
      );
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
      await assertTextAllowed({
        surface: "profile",
        fields: [{ name: "display name", text: displayName }],
      });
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
        );
      } catch (profileError) {
        console.error("[profile] Failed to update account kind:", profileError);
        return Response.json(
          { error: "Could not update account type" },
          { status: 500 },
        );
      }
    }

    const profile = await getOrCreateUserProfile(
      authUser.id,
      readRoleFromUserMetadata(authUser.user_metadata) ?? "client",
    );

    return Response.json({ user: toPublicUser(authUser, profile) });
  } catch (error) {
    const moderationResponse = contentModerationErrorResponse(error);
    if (moderationResponse) return moderationResponse;
    throw error;
  }
}
