import {
  REVIEW_IMAGE_MAX_BYTES,
  REVIEW_IMAGE_MAX_COUNT,
} from "@/domains/business/schemas";

export const REVIEW_IMAGE_BUCKET = "review-images";
export { REVIEW_IMAGE_MAX_COUNT, REVIEW_IMAGE_MAX_BYTES };

export const INVALID_REVIEW_IMAGE_URL_ERROR = "INVALID_REVIEW_IMAGE_URL";

const REVIEW_IMAGE_EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export function extForReviewImageMime(mime: string): string | null {
  const normalized = mime.split(";")[0]?.trim().toLowerCase() ?? "";
  return REVIEW_IMAGE_EXT_BY_MIME[normalized] ?? null;
}

export function reviewImageFileError(file: File): "invalidType" | "tooLarge" | null {
  if (!extForReviewImageMime(file.type)) return "invalidType";
  if (file.size > REVIEW_IMAGE_MAX_BYTES) return "tooLarge";
  return null;
}

/**
 * Only accept public URLs from our review-images bucket for this business.
 * Path must be `/storage/v1/object/public/review-images/{businessId}/...`
 * with no `..` segments.
 */
export function isAllowedReviewImageUrl(
  url: string,
  businessId: number,
): boolean {
  if (!Number.isFinite(businessId) || businessId <= 0) return false;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return false;
  }

  const marker = `/storage/v1/object/public/${REVIEW_IMAGE_BUCKET}/`;
  const idx = parsed.pathname.indexOf(marker);
  if (idx < 0) return false;

  const objectPath = decodeURIComponent(
    parsed.pathname.slice(idx + marker.length),
  );
  if (!objectPath || objectPath.includes("..") || objectPath.includes("//")) {
    return false;
  }

  const prefix = `${businessId}/`;
  if (!objectPath.startsWith(prefix)) return false;

  const rest = objectPath.slice(prefix.length);
  // Upload convention: `{businessId}/{uuid}.ext` (single segment).
  return /^[^/]+\.(jpe?g|png|webp)$/i.test(rest);
}

export function assertReviewImageUrlsAllowed(
  urls: readonly string[],
  businessId: number,
): void {
  for (const url of urls) {
    if (!isAllowedReviewImageUrl(url, businessId)) {
      throw new Error(INVALID_REVIEW_IMAGE_URL_ERROR);
    }
  }
}
