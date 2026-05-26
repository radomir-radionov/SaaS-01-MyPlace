import { randomUUID } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  BUSINESS_PORTFOLIO_IMAGE_BUCKET,
  extForPortfolioImageMime,
  MAX_PORTFOLIO_IMAGE_BYTES,
} from "@/domains/business/portfolio-image-constants";

export {
  BUSINESS_PORTFOLIO_IMAGE_BUCKET,
  MAX_PORTFOLIO_IMAGE_BYTES,
} from "@/domains/business/portfolio-image-constants";

export function buildPortfolioImageObjectPath(
  businessId: number,
  mime: string,
): string | null {
  const ext = extForPortfolioImageMime(mime);
  if (!ext) return null;
  return `${businessId}/${randomUUID()}${ext}`;
}

export async function uploadBusinessPortfolioImage(
  supabase: SupabaseClient,
  businessId: number,
  file: { buffer: Buffer; mime: string; size: number },
): Promise<string> {
  if (file.size > MAX_PORTFOLIO_IMAGE_BYTES) {
    throw new Error("IMAGE_TOO_LARGE");
  }

  const objectPath = buildPortfolioImageObjectPath(businessId, file.mime);
  if (!objectPath) {
    throw new Error("INVALID_IMAGE_TYPE");
  }

  const { error: uploadError } = await supabase.storage
    .from(BUSINESS_PORTFOLIO_IMAGE_BUCKET)
    .upload(objectPath, file.buffer, {
      contentType: file.mime.split(";")[0]?.trim() || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message || "UPLOAD_FAILED");
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUSINESS_PORTFOLIO_IMAGE_BUCKET).getPublicUrl(objectPath);

  return publicUrl;
}
