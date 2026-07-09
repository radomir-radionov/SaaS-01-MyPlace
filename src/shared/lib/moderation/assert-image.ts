import {
  ContentModerationError,
  ContentModerationUnavailableError,
  type ContentModerationSurface,
} from "@/shared/lib/moderation";

export type ModerationImageInput = {
  readonly buffer: Buffer;
  readonly mime: string;
};

function isModerationEnabled(): boolean {
  return process.env.CONTENT_MODERATION_ENABLED !== "false";
}

/**
 * Server-side NSFW check for uploaded images (NSFWJS).
 * Import this module only from image-upload API routes so public pages
 * do not pull TensorFlow into their serverless traces.
 */
export async function assertImageAllowed(input: {
  readonly image: ModerationImageInput;
  readonly surface: ContentModerationSurface;
}): Promise<void> {
  if (!isModerationEnabled()) return;

  try {
    const { classifyImageBuffer } = await import("./nsfw-image");
    const result = await classifyImageBuffer(input.image.buffer);
    if (result.flagged) {
      throw new ContentModerationError({
        reason: "provider-flagged",
        surface: input.surface,
        categories: result.categories,
      });
    }
  } catch (error) {
    if (error instanceof ContentModerationError) throw error;
    console.error(
      "[moderation] Image moderation provider failed:",
      error instanceof Error ? error.message : error,
    );
    throw new ContentModerationUnavailableError(input.surface);
  }
}
