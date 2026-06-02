import { randomUUID } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  extForReviewImageMime,
  REVIEW_IMAGE_BUCKET,
  REVIEW_IMAGE_MAX_BYTES,
} from "@/domains/business/review-image-constants";

export { REVIEW_IMAGE_BUCKET, REVIEW_IMAGE_MAX_BYTES };

export function buildReviewImageObjectPath(
  businessId: number,
  mime: string,
): string | null {
  const ext = extForReviewImageMime(mime);
  if (!ext) return null;
  return `${businessId}/${randomUUID()}${ext}`;
}

export async function uploadReviewImage(
  supabase: SupabaseClient,
  businessId: number,
  file: { buffer: Buffer; mime: string; size: number },
): Promise<string> {
  if (file.size > REVIEW_IMAGE_MAX_BYTES) {
    throw new Error("IMAGE_TOO_LARGE");
  }

  const objectPath = buildReviewImageObjectPath(businessId, file.mime);
  if (!objectPath) {
    throw new Error("INVALID_IMAGE_TYPE");
  }

  const { error: uploadError } = await supabase.storage
    .from(REVIEW_IMAGE_BUCKET)
    .upload(objectPath, file.buffer, {
      contentType: file.mime.split(";")[0]?.trim() || "application/octet-stream",
      upsert: false,
    });
  if (uploadError) {
    throw new Error(uploadError.message || "UPLOAD_FAILED");
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(REVIEW_IMAGE_BUCKET).getPublicUrl(objectPath);

  return publicUrl;
}
