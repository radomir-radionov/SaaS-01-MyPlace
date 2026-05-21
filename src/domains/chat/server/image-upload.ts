import { randomUUID } from "node:crypto";

import {
  CONVERSATION_IMAGE_BUCKET,
  extForConversationImageMime,
} from "@/domains/chat/image-constants";

export { CONVERSATION_IMAGE_BUCKET, MAX_CONVERSATION_IMAGE_BYTES } from "@/domains/chat/image-constants";

export function buildConversationImagePath(
  conversationId: string,
  mime: string,
): string | null {
  const ext = extForConversationImageMime(mime);
  if (!ext) return null;
  return `${conversationId}/${randomUUID()}${ext}`;
}
