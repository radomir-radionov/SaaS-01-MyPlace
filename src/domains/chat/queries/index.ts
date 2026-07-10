import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import type {
  ConversationMessage,
  ConversationMessagesResponse,
  ConversationRequestedItem,
  ConversationThread,
} from "@/domains/chat/schemas";
import { NO_BUSINESS_OWNER_ERROR } from "@/domains/chat/schemas";
import { ApiError, fetchAPI } from "./api-client";

/** Poll intervals — active chat uses faster cadence. */
export const CONVERSATIONS_POLL_ACTIVE_MS = 3_000;
export const CONVERSATIONS_POLL_IDLE_MS = 8_000;
export const MESSAGES_POLL_MS = 2_000;

export function threadActivityTime(thread: ConversationThread): number {
  const lastMessageAt = thread.lastMessage?.createdAt;
  if (lastMessageAt) {
    return new Date(lastMessageAt).getTime();
  }
  return new Date(thread.updatedAt).getTime();
}

export function sortThreadsByRecency(
  threads: readonly ConversationThread[],
): ConversationThread[] {
  return [...threads].sort(
    (a, b) => threadActivityTime(b) - threadActivityTime(a),
  );
}

export function pickLatestThreadForBusiness(
  threads: readonly ConversationThread[],
  businessId: number,
): ConversationThread | null {
  const matches = threads.filter((thread) => thread.businessId === businessId);
  if (matches.length === 0) return null;
  return sortThreadsByRecency(matches)[0] ?? null;
}

/**
 * Client-side read watermarks so a stale GET /conversations poll cannot
 * resurrect hasUnread after the open thread was already acknowledged.
 */
const locallyAcknowledgedReadMessageIds = new Map<string, number>();

export function rememberConversationReadAcknowledgement(
  conversationId: string,
  messageId: number,
): void {
  // Optimistic send uses negative ids — ignore those watermarks.
  if (messageId <= 0) return;
  const previous = locallyAcknowledgedReadMessageIds.get(conversationId);
  if (previous != null && previous >= messageId) return;
  locallyAcknowledgedReadMessageIds.set(conversationId, messageId);
}

export function clearLocalConversationReadAcknowledgements(): void {
  locallyAcknowledgedReadMessageIds.clear();
}

export function applyLocalConversationReadState(
  threads: ConversationThread[],
): ConversationThread[] {
  if (locallyAcknowledgedReadMessageIds.size === 0) return threads;
  let changed = false;
  const next = threads.map((thread) => {
    if (!thread.hasUnread) return thread;
    const ackedId = locallyAcknowledgedReadMessageIds.get(thread.id);
    if (ackedId == null) return thread;
    const lastId = thread.lastMessage?.id;
    if (lastId == null || lastId > ackedId) return thread;
    changed = true;
    return { ...thread, hasUnread: false };
  });
  return changed ? next : threads;
}

export function syncConversationFromMessage(
  queryClient: QueryClient,
  conversationId: string,
  message: ConversationMessage,
  viewerUserId: string | undefined,
  options?: { markRead?: boolean },
): void {
  const isFromViewer =
    viewerUserId != null && message.senderUserId === viewerUserId;
  const markRead = options?.markRead === true || isFromViewer;
  if (markRead) {
    rememberConversationReadAcknowledgement(conversationId, message.id);
  }

  queryClient.setQueryData<ConversationThread[]>(["conversations"], (old) => {
    if (!old) return old;
    const updated = old.map((row) => {
      if (row.id !== conversationId) return row;
      return {
        ...row,
        updatedAt: message.createdAt,
        lastMessage: {
          id: message.id,
          body: message.body,
          imageUrl: message.imageUrl,
          senderUserId: message.senderUserId,
          createdAt: message.createdAt,
        },
        hasUnread: markRead ? false : true,
      };
    });
    return sortThreadsByRecency(updated);
  });
}

export function prefetchConversationMessages(
  queryClient: QueryClient,
  conversationId: string,
): void {
  void queryClient.prefetchQuery({
    queryKey: ["conversation-messages", conversationId],
    queryFn: () =>
      fetchAPI<ConversationMessagesResponse>(
        `/conversations/${conversationId}/messages?limit=50`,
      ),
    staleTime: 5_000,
  });
}

export type OpenConversationResult =
  | Readonly<{ status: "opened"; thread: ConversationThread }>
  | Readonly<{ status: "no-owner"; thread: null }>;

export function useConversations(
  enabled = true,
  options?: {
    refetchInterval?: number | false;
    refetchOnWindowFocus?: boolean;
  },
) {
  return useQuery({
    queryKey: ["conversations"],
    queryFn: async () => {
      const threads = await fetchAPI<ConversationThread[]>("/conversations");
      return applyLocalConversationReadState(threads);
    },
    enabled,
    staleTime: 2_000,
    refetchInterval: options?.refetchInterval ?? false,
    refetchOnWindowFocus: options?.refetchOnWindowFocus ?? false,
  });
}

/** Opens (or creates) a shopper thread once per business — avoids mutation loops in effects. */
export function useOpenConversationForBusiness(
  businessId: number | null | undefined,
  enabled = true,
  requestedItem?: ConversationRequestedItem | null,
) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: [
      "open-conversation",
      businessId,
      requestedItem?.kind ?? null,
      requestedItem?.itemId ?? null,
    ],
    queryFn: async () => {
      try {
        const data = await fetchAPI<
          ConversationThread | { code?: string; error?: string }
        >("/conversations", {
          method: "POST",
          body: JSON.stringify({
            businessId,
            ...(requestedItem ? { requestedItem } : {}),
          }),
        });

        if ("code" in data && data.code === NO_BUSINESS_OWNER_ERROR) {
          return {
            status: "no-owner",
            thread: null,
          } satisfies OpenConversationResult;
        }

        const thread = data as ConversationThread;
        void queryClient.invalidateQueries({ queryKey: ["conversations"] });
        return { status: "opened", thread } satisfies OpenConversationResult;
      } catch (error) {
        if (
          error instanceof ApiError &&
          error.code === NO_BUSINESS_OWNER_ERROR
        ) {
          return {
            status: "no-owner",
            thread: null,
          } satisfies OpenConversationResult;
        }
        throw error;
      }
    },
    enabled: enabled && businessId != null,
    staleTime: Number.POSITIVE_INFINITY,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    retry: false,
  });
}

export function countUnreadConversations(
  threads: readonly ConversationThread[] | undefined,
): number {
  if (!threads?.length) return 0;
  return threads.filter((thread) => thread.hasUnread).length;
}

/** Optimistically clear unread for a thread in the shared conversations cache. */
export function markConversationReadInCache(
  queryClient: QueryClient,
  conversationId: string,
  latestMessage?: ConversationMessage | null,
): void {
  if (latestMessage != null) {
    rememberConversationReadAcknowledgement(conversationId, latestMessage.id);
  }
  queryClient.setQueryData<ConversationThread[]>(["conversations"], (old) => {
    if (!old) return old;
    return old.map((row) => {
      if (row.id !== conversationId) return row;
      if (!row.hasUnread && latestMessage == null) return row;
      return {
        ...row,
        hasUnread: false,
        ...(latestMessage
          ? {
              lastMessage: {
                id: latestMessage.id,
                body: latestMessage.body,
                imageUrl: latestMessage.imageUrl,
                senderUserId: latestMessage.senderUserId,
                createdAt: latestMessage.createdAt,
              },
            }
          : {}),
      };
    });
  });
}

async function syncConversationReadOnServer(conversationId: string): Promise<void> {
  try {
    await fetchAPI<{ ok: boolean }>(`/conversations/${conversationId}/read`, {
      method: "POST",
    });
  } catch {
    // Best-effort; opening messages also marks read on the server.
  }
}

/** Update cache immediately and persist read state on the server without waiting for messages. */
export function acknowledgeConversationRead(
  queryClient: QueryClient,
  conversationId: string,
  latestMessage?: ConversationMessage | null,
): void {
  markConversationReadInCache(queryClient, conversationId, latestMessage);
  void syncConversationReadOnServer(conversationId);
}

export function useConversationMessages(
  conversationId: string | undefined,
  options?: { enabled?: boolean; refetchInterval?: number | false },
) {
  const enabled =
    (options?.enabled ?? true) && conversationId != null && conversationId.length > 0;

  return useQuery({
    queryKey: ["conversation-messages", conversationId],
    queryFn: () =>
      fetchAPI<ConversationMessagesResponse>(
        `/conversations/${conversationId}/messages?limit=50`,
      ),
    enabled,
    staleTime: 3_000,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

export type { ConversationMessage, ConversationThread };
