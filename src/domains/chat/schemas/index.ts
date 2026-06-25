import { z } from "zod";

export const conversationRequestedItemSchema = z.object({
  kind: z.enum(["service", "product"]),
  itemId: z.number().int().positive(),
});

export type ConversationRequestedItem = z.infer<
  typeof conversationRequestedItemSchema
>;

export const createConversationBodySchema = z.object({
  businessId: z.number().int().positive(),
  requestedItem: conversationRequestedItemSchema.optional(),
});

export type CreateConversationBody = z.infer<typeof createConversationBodySchema>;

export const sendMessageBodySchema = z.object({
  body: z.string().trim().max(2000),
});

export type SendMessageBody = z.infer<typeof sendMessageBodySchema>;

/** Client-side payload when sending text and/or an image. */
export type SendMessageInput = {
  body?: string;
  file?: File | null;
};

export type ConversationBusinessSummary = {
  id: number;
  slug: string;
  name: string;
  logo: string | null;
};

export type ConversationPeerSummary = {
  userId: string;
  displayName: string;
  handle: string;
  avatarUrl: string | null;
};

export type ConversationThread = {
  id: string;
  businessId: number;
  clientUserId: string;
  ownerUserId: string;
  createdAt: string;
  updatedAt: string;
  business: ConversationBusinessSummary;
  /** Other participant (client when viewer is owner; owner when viewer is client). */
  peer: ConversationPeerSummary | null;
  requestedItem: ConversationRequestedItem | null;
  lastMessage: {
    id: number;
    body: string;
    imageUrl: string | null;
    senderUserId: string;
    createdAt: string;
  } | null;
  /** True when the viewer has not read the latest peer message. */
  hasUnread: boolean;
  /** When the viewer sent the last message, whether the peer has read it. */
  isLastMessageReadByPeer: boolean;
};

export type ConversationMessage = {
  id: number;
  conversationId: string;
  senderUserId: string;
  body: string;
  imageUrl: string | null;
  createdAt: string;
};

export type ConversationMessagesResponse = {
  messages: ConversationMessage[];
  hasMore: boolean;
  /** Other participant's last read message id (for outgoing read receipts). */
  peerLastReadMessageId: number | null;
};

export const NO_BUSINESS_OWNER_ERROR = "NO_BUSINESS_OWNER";
export const CANNOT_MESSAGE_OWN_BUSINESS_ERROR = "CANNOT_MESSAGE_OWN_BUSINESS";
export const CONVERSATION_NOT_FOUND_ERROR = "CONVERSATION_NOT_FOUND";
export const NOT_CONVERSATION_PARTICIPANT_ERROR = "NOT_CONVERSATION_PARTICIPANT";
export const MESSAGING_UNAVAILABLE_ERROR = "MESSAGING_UNAVAILABLE";
export const INVALID_MESSAGE_CONTENT_ERROR = "INVALID_MESSAGE_CONTENT";
export const INVALID_IMAGE_TYPE_ERROR = "INVALID_IMAGE_TYPE";
export const IMAGE_TOO_LARGE_ERROR = "IMAGE_TOO_LARGE";
