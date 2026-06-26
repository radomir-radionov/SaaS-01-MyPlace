import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";
import { getBusinessById } from "@/domains/business/server";
import { getBusinessOwnerUserId } from "@/domains/business/server/ownership";
import {
  getProfileAvatarUrl,
  getProfileDisplayName,
} from "@/domains/auth/profile-display";
import type { PublicUser } from "@/domains/auth/types/public-user";
import type {
  ConversationBusinessSummary,
  ConversationMessage,
  ConversationMessagesResponse,
  ConversationPeerSummary,
  ConversationRequestedItem,
  ConversationThread,
} from "@/domains/chat/schemas";
import {
  CONVERSATION_NOT_FOUND_ERROR,
  IMAGE_TOO_LARGE_ERROR,
  INVALID_IMAGE_TYPE_ERROR,
  INVALID_MESSAGE_CONTENT_ERROR,
  MESSAGING_UNAVAILABLE_ERROR,
  NO_BUSINESS_OWNER_ERROR,
  NOT_CONVERSATION_PARTICIPANT_ERROR,
} from "@/domains/chat/schemas";
import {
  buildConversationImagePath,
  CONVERSATION_IMAGE_BUCKET,
  MAX_CONVERSATION_IMAGE_BYTES,
} from "./image-upload";
import type { User } from "@supabase/supabase-js";

type BusinessEmbed = {
  id: number;
  slug: string;
  name: string;
  logo: string | null;
};

type ConversationRow = {
  id: string;
  business_id: number;
  client_user_id: string;
  owner_user_id: string;
  created_at: string;
  updated_at: string;
  client_last_read_message_id: number | null;
  owner_last_read_message_id: number | null;
  requested_item_kind: string | null;
  requested_item_id: number | null;
  businesses: BusinessEmbed | BusinessEmbed[] | null;
};

const CONVERSATION_SELECT =
  "id, business_id, client_user_id, owner_user_id, created_at, updated_at, client_last_read_message_id, owner_last_read_message_id, requested_item_kind, requested_item_id, businesses ( id, slug, name, logo )";

function normalizeBusinessEmbed(
  value: ConversationRow["businesses"],
): BusinessEmbed | null {
  if (value == null) return null;
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

type MessageRow = {
  id: number;
  conversation_id: string;
  sender_user_id: string;
  body: string;
  image_url: string | null;
  created_at: string;
};

export type SendMessagePayload = {
  body: string;
  image?: {
    buffer: Buffer;
    mime: string;
    size: number;
  };
};

function requireMessagingDb() {
  const sb = getSupabaseAdmin();
  if (!sb) {
    throw new Error(MESSAGING_UNAVAILABLE_ERROR);
  }
  return sb;
}

function mapBusiness(
  embed: ConversationRow["businesses"],
): ConversationBusinessSummary {
  const row = normalizeBusinessEmbed(embed);
  if (!row) {
    throw new Error("Business not found for conversation");
  }
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    logo: row.logo,
  };
}

function mapMessage(row: MessageRow): ConversationMessage {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderUserId: row.sender_user_id,
    body: row.body,
    imageUrl: row.image_url,
    createdAt: row.created_at,
  };
}

function getViewerLastReadMessageId(
  row: Pick<
    ConversationRow,
    "client_user_id" | "owner_user_id" | "client_last_read_message_id" | "owner_last_read_message_id"
  >,
  viewerUserId: string,
): number | null {
  if (viewerUserId === row.client_user_id) {
    return row.client_last_read_message_id;
  }
  if (viewerUserId === row.owner_user_id) {
    return row.owner_last_read_message_id;
  }
  return null;
}

function isConversationUnreadForViewer(
  row: Pick<
    ConversationRow,
    "client_user_id" | "owner_user_id" | "client_last_read_message_id" | "owner_last_read_message_id"
  >,
  viewerUserId: string,
  lastMessage: ConversationMessage | null,
): boolean {
  if (!lastMessage) return false;
  if (lastMessage.senderUserId === viewerUserId) return false;

  const lastRead = getViewerLastReadMessageId(row, viewerUserId);
  if (lastRead == null) return true;
  return lastMessage.id > lastRead;
}

function peerHandleFromEmail(email: string | undefined): string {
  if (!email) return "client";
  const local = email.split("@")[0] ?? "";
  const sanitized = local.replace(/[^a-zA-Z0-9_-]/g, "-").toLowerCase();
  return sanitized || "client";
}

function mapAuthUserToPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    user_metadata: user.user_metadata ?? {},
    created_at: user.created_at,
    role: "client",
    subscriptionTier: "free",
  };
}

function mapPeerFromAuthUser(user: User): ConversationPeerSummary {
  const publicUser = mapAuthUserToPublicUser(user);
  const displayName = getProfileDisplayName(publicUser).trim() || "Client";
  const avatarUrl = getProfileAvatarUrl(publicUser) || null;
  return {
    userId: user.id,
    displayName,
    handle: peerHandleFromEmail(user.email),
    avatarUrl,
  };
}

function fallbackPeerSummary(userId: string): ConversationPeerSummary {
  return {
    userId,
    displayName: "Client",
    handle: "client",
    avatarUrl: null,
  };
}

async function fetchPeerSummariesByUserIds(
  userIds: readonly string[],
): Promise<Map<string, ConversationPeerSummary>> {
  const uniqueIds = [...new Set(userIds.filter((id) => id.length > 0))];
  const out = new Map<string, ConversationPeerSummary>();
  if (uniqueIds.length === 0) return out;

  const sb = getSupabaseAdmin();
  if (!sb) {
    for (const userId of uniqueIds) {
      out.set(userId, fallbackPeerSummary(userId));
    }
    return out;
  }

  await Promise.all(
    uniqueIds.map(async (userId) => {
      const { data, error } = await sb.auth.admin.getUserById(userId);
      if (error || !data.user) {
        out.set(userId, fallbackPeerSummary(userId));
        return;
      }
      out.set(userId, mapPeerFromAuthUser(data.user));
    }),
  );

  return out;
}

function resolvePeerUserId(
  row: Pick<ConversationRow, "client_user_id" | "owner_user_id">,
  viewerUserId: string,
): string | null {
  if (viewerUserId === row.owner_user_id) {
    return row.client_user_id;
  }
  if (viewerUserId === row.client_user_id) {
    return row.owner_user_id;
  }
  return null;
}

function mapRequestedItem(
  row: Pick<ConversationRow, "requested_item_kind" | "requested_item_id">,
): ConversationRequestedItem | null {
  if (
    row.requested_item_kind !== "service" &&
    row.requested_item_kind !== "product"
  ) {
    return null;
  }
  if (row.requested_item_id == null || row.requested_item_id <= 0) {
    return null;
  }
  return {
    kind: row.requested_item_kind,
    itemId: row.requested_item_id,
  };
}

function isLastMessageReadByPeer(
  row: Pick<
    ConversationRow,
    "client_user_id" | "owner_user_id" | "client_last_read_message_id" | "owner_last_read_message_id"
  >,
  viewerUserId: string,
  lastMessage: ConversationMessage | null,
): boolean {
  if (!lastMessage || lastMessage.senderUserId !== viewerUserId) {
    return false;
  }

  const peerLastReadMessageId = getPeerLastReadMessageId(row, viewerUserId);
  return (
    peerLastReadMessageId != null && lastMessage.id <= peerLastReadMessageId
  );
}

function mapThread(
  row: ConversationRow,
  lastMessage: ConversationMessage | null,
  viewerUserId: string,
  peer: ConversationPeerSummary | null = null,
): ConversationThread {
  return {
    id: row.id,
    businessId: row.business_id,
    clientUserId: row.client_user_id,
    ownerUserId: row.owner_user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    business: mapBusiness(normalizeBusinessEmbed(row.businesses)),
    peer,
    requestedItem: mapRequestedItem(row),
    lastMessage: lastMessage
      ? {
          id: lastMessage.id,
          body: lastMessage.body,
          imageUrl: lastMessage.imageUrl,
          senderUserId: lastMessage.senderUserId,
          createdAt: lastMessage.createdAt,
        }
      : null,
    hasUnread: isConversationUnreadForViewer(row, viewerUserId, lastMessage),
    isLastMessageReadByPeer: isLastMessageReadByPeer(
      row,
      viewerUserId,
      lastMessage,
    ),
  };
}

async function fetchLastMessagesByConversationIds(
  conversationIds: string[],
): Promise<Map<string, ConversationMessage>> {
  const out = new Map<string, ConversationMessage>();
  if (conversationIds.length === 0) return out;

  const sb = requireMessagingDb();
  const { data, error } = await sb
    .from("conversation_messages")
    .select("id, conversation_id, sender_user_id, body, image_url, created_at")
    .in("conversation_id", conversationIds)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  for (const row of (data as MessageRow[]) ?? []) {
    if (!out.has(row.conversation_id)) {
      out.set(row.conversation_id, mapMessage(row));
    }
  }
  return out;
}

export async function getConversationById(
  conversationId: string,
): Promise<ConversationRow | null> {
  const sb = requireMessagingDb();
  const { data, error } = await sb
    .from("business_conversations")
    .select(CONVERSATION_SELECT)
    .eq("id", conversationId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? (data as unknown as ConversationRow) : null;
}

export function isConversationParticipant(
  row: Pick<ConversationRow, "client_user_id" | "owner_user_id">,
  userId: string,
): boolean {
  return row.client_user_id === userId || row.owner_user_id === userId;
}

function getPeerLastReadMessageId(
  row: Pick<
    ConversationRow,
    "client_user_id" | "owner_user_id" | "client_last_read_message_id" | "owner_last_read_message_id"
  >,
  userId: string,
): number | null {
  if (userId === row.client_user_id) {
    return row.owner_last_read_message_id;
  }
  if (userId === row.owner_user_id) {
    return row.client_last_read_message_id;
  }
  return null;
}

async function markConversationRead(
  conversation: Pick<
    ConversationRow,
    | "id"
    | "client_user_id"
    | "owner_user_id"
    | "client_last_read_message_id"
    | "owner_last_read_message_id"
  >,
  userId: string,
  messageId: number,
): Promise<void> {
  const isClient = userId === conversation.client_user_id;
  const currentLastRead = isClient
    ? conversation.client_last_read_message_id
    : conversation.owner_last_read_message_id;

  if (currentLastRead != null && messageId <= currentLastRead) {
    return;
  }

  const sb = requireMessagingDb();
  const update = isClient
    ? { client_last_read_message_id: messageId }
    : { owner_last_read_message_id: messageId };

  const { error } = await sb
    .from("business_conversations")
    .update(update)
    .eq("id", conversation.id);

  if (error) throw new Error(error.message);
}

export async function assertConversationParticipant(
  conversationId: string,
  userId: string,
): Promise<ConversationRow> {
  const row = await getConversationById(conversationId);
  if (!row) {
    throw new Error(CONVERSATION_NOT_FOUND_ERROR);
  }
  if (!isConversationParticipant(row, userId)) {
    throw new Error(NOT_CONVERSATION_PARTICIPANT_ERROR);
  }
  return row;
}

export async function deleteConversation(
  conversationId: string,
  userId: string,
): Promise<void> {
  await assertConversationParticipant(conversationId, userId);
  const sb = requireMessagingDb();
  const { error } = await sb
    .from("business_conversations")
    .delete()
    .eq("id", conversationId);

  if (error) throw new Error(error.message);
}

export async function getOrCreateConversation(
  businessId: number,
  clientUserId: string,
  requestedItem?: ConversationRequestedItem | null,
): Promise<ConversationThread> {
  const business = await getBusinessById(businessId);
  if (!business) {
    throw new Error("Business not found");
  }

  const ownerUserId = await getBusinessOwnerUserId(businessId);
  if (!ownerUserId) {
    throw new Error(NO_BUSINESS_OWNER_ERROR);
  }

  const upsertPayload: Record<string, unknown> = {
    business_id: businessId,
    client_user_id: clientUserId,
    owner_user_id: ownerUserId,
  };
  if (requestedItem) {
    upsertPayload.requested_item_kind = requestedItem.kind;
    upsertPayload.requested_item_id = requestedItem.itemId;
  }

  const sb = requireMessagingDb();
  const { data, error } = await sb
    .from("business_conversations")
    .upsert(upsertPayload, { onConflict: "business_id,client_user_id" })
    .select(CONVERSATION_SELECT)
    .single();

  if (error) throw new Error(error.message);

  const row = data as unknown as ConversationRow;
  const lastById = await fetchLastMessagesByConversationIds([row.id]);
  const peerSummaries = await fetchPeerSummariesByUserIds([
    resolvePeerUserId(row, clientUserId) ?? row.owner_user_id,
  ]);
  const peerUserId = resolvePeerUserId(row, clientUserId);
  const peer =
    peerUserId != null
      ? (peerSummaries.get(peerUserId) ?? fallbackPeerSummary(peerUserId))
      : null;
  return mapThread(row, lastById.get(row.id) ?? null, clientUserId, peer);
}

export async function listConversationsForUser(
  userId: string,
): Promise<ConversationThread[]> {
  const sb = requireMessagingDb();
  const { data, error } = await sb
    .from("business_conversations")
    .select(CONVERSATION_SELECT)
    .or(`client_user_id.eq.${userId},owner_user_id.eq.${userId}`)
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);

  const rows = ((data as unknown as ConversationRow[]) ?? []);
  const lastById = await fetchLastMessagesByConversationIds(
    rows.map((r) => r.id),
  );
  const peerIds = rows
    .map((row) => resolvePeerUserId(row, userId))
    .filter((id): id is string => id != null);
  const peerSummaries = await fetchPeerSummariesByUserIds(peerIds);

  return rows.map((row) => {
    const peerUserId = resolvePeerUserId(row, userId);
    const peer =
      peerUserId != null
        ? (peerSummaries.get(peerUserId) ?? fallbackPeerSummary(peerUserId))
        : null;
    return mapThread(row, lastById.get(row.id) ?? null, userId, peer);
  });
}

export async function markConversationReadToLatest(
  conversationId: string,
  userId: string,
): Promise<void> {
  const conversation = await assertConversationParticipant(conversationId, userId);
  const sb = requireMessagingDb();
  const { data, error } = await sb
    .from("conversation_messages")
    .select("id")
    .eq("conversation_id", conversationId)
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);

  const latestId = (data as { id: number } | null)?.id;
  if (latestId != null) {
    await markConversationRead(conversation, userId, latestId);
  }
}

export async function listMessages(
  conversationId: string,
  userId: string,
  options: { limit: number; beforeId?: number },
): Promise<ConversationMessagesResponse> {
  const conversation = await assertConversationParticipant(conversationId, userId);

  const limit = Math.min(Math.max(options.limit, 1), 100);
  const sb = requireMessagingDb();

  let query = sb
    .from("conversation_messages")
    .select("id, conversation_id, sender_user_id, body, image_url, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(limit + 1);

  if (options.beforeId != null) {
    query = query.lt("id", options.beforeId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows = (data as MessageRow[]) ?? [];
  const hasMore = rows.length > limit;
  const slice = hasMore ? rows.slice(0, limit) : rows;
  const messages = slice.map(mapMessage).reverse();

  if (messages.length > 0 && options.beforeId == null) {
    const latestId = messages[messages.length - 1]?.id;
    if (latestId != null) {
      await markConversationRead(conversation, userId, latestId);
    }
  }

  return {
    messages,
    hasMore,
    peerLastReadMessageId: getPeerLastReadMessageId(conversation, userId),
  };
}

export async function sendMessage(
  conversationId: string,
  userId: string,
  payload: SendMessagePayload,
): Promise<ConversationMessage> {
  const conversation = await assertConversationParticipant(
    conversationId,
    userId,
  );

  if (!isConversationParticipant(conversation, userId)) {
    throw new Error(NOT_CONVERSATION_PARTICIPANT_ERROR);
  }

  const body = payload.body.trim();
  const hasImage = payload.image != null;

  if (!hasImage && body.length === 0) {
    throw new Error(INVALID_MESSAGE_CONTENT_ERROR);
  }

  let imageUrl: string | null = null;
  const image = payload.image;
  if (image != null) {
    if (image.size > MAX_CONVERSATION_IMAGE_BYTES) {
      throw new Error(IMAGE_TOO_LARGE_ERROR);
    }

    const objectPath = buildConversationImagePath(conversationId, image.mime);
    if (!objectPath) {
      throw new Error(INVALID_IMAGE_TYPE_ERROR);
    }

    const sb = requireMessagingDb();
    const { error: uploadError } = await sb.storage
      .from(CONVERSATION_IMAGE_BUCKET)
      .upload(objectPath, image.buffer, {
        contentType: image.mime.split(";")[0]?.trim() || "application/octet-stream",
        upsert: false,
      });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    const {
      data: { publicUrl },
    } = sb.storage.from(CONVERSATION_IMAGE_BUCKET).getPublicUrl(objectPath);
    imageUrl = publicUrl;
  }

  const sb = requireMessagingDb();
  const now = new Date().toISOString();

  const { data, error } = await sb
    .from("conversation_messages")
    .insert({
      conversation_id: conversationId,
      sender_user_id: userId,
      body,
      image_url: imageUrl,
    })
    .select("id, conversation_id, sender_user_id, body, image_url, created_at")
    .single();

  if (error) throw new Error(error.message);

  const { error: updateError } = await sb
    .from("business_conversations")
    .update({ updated_at: now })
    .eq("id", conversationId);

  if (updateError) throw new Error(updateError.message);

  return mapMessage(data as MessageRow);
}
