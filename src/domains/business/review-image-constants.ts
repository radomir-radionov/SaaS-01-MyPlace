import {
  REVIEW_IMAGE_MAX_BYTES,
  REVIEW_IMAGE_MAX_COUNT,
} from "@/domains/business/schemas";

export const REVIEW_IMAGE_BUCKET = "review-images";
export { REVIEW_IMAGE_MAX_COUNT, REVIEW_IMAGE_MAX_BYTES };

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
