import type { ConversationMessage } from "@/domains/chat/schemas";

/** Whether the peer has read this message (outgoing read receipts). */
export function isMessageReadByPeer(
  message: Pick<ConversationMessage, "id">,
  peerLastReadMessageId: number | null | undefined,
): boolean {
  // Optimistic sends use negative ids; `id <= peerLastRead` would look "read".
  if (message.id <= 0) return false;
  return peerLastReadMessageId != null && message.id <= peerLastReadMessageId;
}
