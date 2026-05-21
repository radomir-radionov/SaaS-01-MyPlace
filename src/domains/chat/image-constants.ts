export const CONVERSATION_IMAGE_BUCKET = "conversation-images";

export const MAX_CONVERSATION_IMAGE_BYTES = 5 * 1024 * 1024;

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export function extForConversationImageMime(mime: string): string | null {
  const normalized = mime.split(";")[0]?.trim().toLowerCase() ?? "";
  return MIME_TO_EXT[normalized] ?? null;
}

export function isAcceptedConversationImageFile(file: File): boolean {
  return extForConversationImageMime(file.type) != null;
}
