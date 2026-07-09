import { cookies } from "next/headers";

import {
  PROFILE_BANNED_CODE,
  assertProfileNotBanned,
} from "@/app/api/_lib/business-access-auth";
import { getSessionUser } from "@/domains/auth/server/get-session-user";
import {
  AVATAR_STORAGE_BUCKET,
  USER_METADATA_AVATAR_URL,
  updateAuthUserProfileMetadata,
} from "@/domains/auth/server/profile-metadata";
import { toPublicUser } from "@/domains/auth/server/public-user";
import { createClient } from "@/shared/lib/supabase/auth/server";
import { assertImageAllowed } from "@/shared/lib/moderation/assert-image";
import { contentModerationErrorResponse } from "@/shared/lib/moderation";
import { enforceImageUploadRateLimits } from "@/shared/lib/abuse/content-abuse-guards";
import {
  INVALID_IMAGE_BYTES_ERROR,
  assertSafeImageBuffer,
} from "@/shared/lib/uploads/image-bytes";

export const runtime = "nodejs";

const MAX_BYTES = 2 * 1024 * 1024;

export async function POST(request: Request) {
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

  const rateLimited = await enforceImageUploadRateLimits(
    request,
    sessionUser.id,
    "avatar",
  );
  if (rateLimited) return rateLimited;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Expected multipart form data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!file || typeof file === "string" || !("arrayBuffer" in file)) {
    return Response.json({ error: "Missing file field" }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return Response.json(
      { error: "Image must be 2 MB or smaller" },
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

  const buffer = Buffer.from(await file.arrayBuffer());
  let safe: { mime: string; ext: string };
  try {
    safe = assertSafeImageBuffer(buffer, { claimedMime: file.type });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === INVALID_IMAGE_BYTES_ERROR
    ) {
      return Response.json(
        { error: "Only JPEG, PNG, or WebP images are allowed" },
        { status: 400 },
      );
    }
    throw error;
  }

  const objectPath = `${user.id}/avatar${safe.ext}`;
  try {
    await assertImageAllowed({
      surface: "avatar",
      image: { buffer, mime: safe.mime },
    });
  } catch (error) {
    const moderationResponse = contentModerationErrorResponse(error);
    if (moderationResponse) return moderationResponse;
    return Response.json({ error: "Could not moderate image" }, { status: 500 });
  }

  const { error: uploadError } = await supabase.storage
    .from(AVATAR_STORAGE_BUCKET)
    .upload(objectPath, buffer, {
      contentType: safe.mime,
      upsert: true,
    });

  if (uploadError) {
    return Response.json(
      { error: uploadError.message || "Could not upload image" },
      { status: 400 },
    );
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(AVATAR_STORAGE_BUCKET).getPublicUrl(objectPath);

  const metaResult = await updateAuthUserProfileMetadata(supabase, user, {
    [USER_METADATA_AVATAR_URL]: publicUrl,
  });

  if ("error" in metaResult) {
    return Response.json({ error: metaResult.error }, { status: 400 });
  }

  return Response.json({
    avatarUrl: publicUrl,
    user: toPublicUser(metaResult.user),
  });
}
