export const BUSINESS_PORTFOLIO_IMAGE_BUCKET = "business-portfolio-images";

/** Max portfolio photos on the public page (preview grid + full gallery dialog). */
export const MAX_PORTFOLIO_IMAGES = 50;

export const MAX_PORTFOLIO_IMAGE_BYTES = 5 * 1024 * 1024;

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export function extForPortfolioImageMime(mime: string): string | null {
  const normalized = mime.split(";")[0]?.trim().toLowerCase() ?? "";
  return MIME_TO_EXT[normalized] ?? null;
}

export function portfolioImageFileError(
  file: File,
): "invalidType" | "tooLarge" | null {
  if (extForPortfolioImageMime(file.type) == null) return "invalidType";
  if (file.size > MAX_PORTFOLIO_IMAGE_BYTES) return "tooLarge";
  return null;
}
