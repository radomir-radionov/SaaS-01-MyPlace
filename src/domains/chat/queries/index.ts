import { useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ConversationMessage,
  ConversationMessagesResponse,
  ConversationRequestedItem,
  ConversationThread,
} from "@/domains/chat/schemas";
import { NO_BUSINESS_OWNER_ERROR } from "@/domains/chat/schemas";
import { ChatApiError, fetchChatAPI } from "./api-client";

export type OpenConversationResult =
  | Readonly<{ status: "opened"; thread: ConversationThread }>
  | Readonly<{ status: "no-owner"; thread: null }>;

export function useConversations(
  enabled = true,
  options?: { refetchInterval?: number | false },
) {
  return useQuery({
    queryKey: ["conversations"],
    queryFn: () => fetchChatAPI<ConversationThread[]>("/conversations"),
    enabled,
    refetchInterval: options?.refetchInterval ?? false,
    refetchOnWindowFocus: false,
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
      const response = await fetch("/api/conversations", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          ...(requestedItem ? { requestedItem } : {}),
        }),
      });
      const data = (await response.json().catch(() => ({
        error: "Request failed",
      }))) as { error?: string; code?: string };

      if (data.code === NO_BUSINESS_OWNER_ERROR) {
        return { status: "no-owner", thread: null } satisfies OpenConversationResult;
      }

      if (!response.ok) {
        const message =
          typeof data.error === "string" ? data.error : "Request failed";
        const code = typeof data.code === "string" ? data.code : undefined;
        throw new ChatApiError(message, code);
      }

      const thread = data as ConversationThread;
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
      return { status: "opened", thread } satisfies OpenConversationResult;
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

export function useConversationMessages(
  conversationId: string | undefined,
  options?: { enabled?: boolean; refetchInterval?: number | false },
) {
  const enabled =
    (options?.enabled ?? true) && conversationId != null && conversationId.length > 0;

  return useQuery({
    queryKey: ["conversation-messages", conversationId],
    queryFn: () =>
      fetchChatAPI<ConversationMessagesResponse>(
        `/conversations/${conversationId}/messages?limit=50`,
      ),
    enabled,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

export type { ConversationMessage, ConversationThread };
