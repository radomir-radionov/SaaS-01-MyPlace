import { useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ConversationMessage,
  ConversationMessagesResponse,
  ConversationThread,
} from "@/domains/chat/schemas";
import { fetchChatAPI } from "./api-client";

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
) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: ["open-conversation", businessId],
    queryFn: async () => {
      const thread = await fetchChatAPI<ConversationThread>("/conversations", {
        method: "POST",
        body: JSON.stringify({ businessId }),
      });
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
      return thread;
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
