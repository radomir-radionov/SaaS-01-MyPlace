import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  ConversationMessage,
  ConversationMessagesResponse,
  ConversationThread,
  CreateConversationBody,
  SendMessageInput,
} from "@/domains/chat/schemas";
import { NO_BUSINESS_OWNER_ERROR } from "@/domains/chat/schemas";
import {
  syncConversationFromMessage,
} from "@/domains/chat/queries";
import { ChatApiError, fetchChatAPI } from "../queries/api-client";

async function postConversationMessage(
  conversationId: string,
  input: SendMessageInput,
): Promise<ConversationMessage> {
  const body = input.body?.trim() ?? "";
  const file = input.file ?? null;

  if (!file && body.length === 0) {
    throw new ChatApiError("Message must include text or an image.");
  }

  if (file) {
    const formData = new FormData();
    if (body.length > 0) {
      formData.set("body", body);
    }
    formData.set("file", file);

    const res = await fetch(`/api/conversations/${conversationId}/messages`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    const data = (await res.json().catch(() => ({
      error: "Request failed",
    }))) as { error?: string; code?: string };

    if (!res.ok) {
      throw new ChatApiError(data.error ?? "Request failed", data.code);
    }

    return data as ConversationMessage;
  }

  return fetchChatAPI<ConversationMessage>(
    `/conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    },
  );
}

type SendMessageContext = {
  previousMessages: ConversationMessagesResponse | undefined;
  previousConversations: ConversationThread[] | undefined;
};

export function useCreateOrOpenConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateConversationBody) => {
      const data = await fetchChatAPI<ConversationThread | { code?: string; error?: string }>(
        "/conversations",
        {
        method: "POST",
        body: JSON.stringify(body),
        },
      );

      if ("code" in data && data.code === NO_BUSINESS_OWNER_ERROR) {
        throw new ChatApiError(
          data.error ?? "This business is not ready to receive messages yet.",
          NO_BUSINESS_OWNER_ERROR,
        );
      }

      return data as ConversationThread;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (conversationId: string) => {
      await fetchChatAPI<{ ok: boolean }>(`/conversations/${conversationId}`, {
        method: "DELETE",
      });
      return conversationId;
    },
    onSuccess: (conversationId) => {
      queryClient.setQueryData<ConversationThread[]>(["conversations"], (old) =>
        old?.filter((thread) => thread.id !== conversationId) ?? old,
      );
      void queryClient.removeQueries({
        queryKey: ["conversation-messages", conversationId],
      });
      void queryClient.removeQueries({
        queryKey: ["open-conversation"],
      });
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

export function useSendConversationMessage(
  conversationId: string | undefined,
  currentUserId: string | undefined,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SendMessageInput) => {
      if (!conversationId) {
        throw new ChatApiError("Conversation not selected.");
      }
      return postConversationMessage(conversationId, input);
    },
    onMutate: async (input) => {
      if (!conversationId || !currentUserId) return undefined;

      const body = input.body?.trim() ?? "";
      const hasFile = input.file != null;
      if (hasFile || body.length === 0) return undefined;

      await queryClient.cancelQueries({
        queryKey: ["conversation-messages", conversationId],
      });

      const previousMessages = queryClient.getQueryData<ConversationMessagesResponse>([
        "conversation-messages",
        conversationId,
      ]);
      const previousConversations = queryClient.getQueryData<ConversationThread[]>([
        "conversations",
      ]);

      const optimisticMessage: ConversationMessage = {
        id: -Date.now(),
        conversationId,
        senderUserId: currentUserId,
        body,
        imageUrl: null,
        createdAt: new Date().toISOString(),
      };

      queryClient.setQueryData<ConversationMessagesResponse>(
        ["conversation-messages", conversationId],
        (old) => ({
          messages: [...(old?.messages ?? []), optimisticMessage],
          hasMore: old?.hasMore ?? false,
          peerLastReadMessageId: old?.peerLastReadMessageId ?? null,
        }),
      );

      syncConversationFromMessage(
        queryClient,
        conversationId,
        optimisticMessage,
        currentUserId,
        { markRead: true },
      );

      return { previousMessages, previousConversations } satisfies SendMessageContext;
    },
    onSuccess: (message, input, context) => {
      if (!conversationId) return;

      if (input.file != null) {
        void queryClient.invalidateQueries({
          queryKey: ["conversation-messages", conversationId],
        });
      } else {
        queryClient.setQueryData<ConversationMessagesResponse>(
          ["conversation-messages", conversationId],
          (old) => {
            const withoutOptimistic =
              old?.messages.filter((row) => row.id > 0) ?? [];
            if (withoutOptimistic.some((row) => row.id === message.id)) {
              return old ?? {
                messages: withoutOptimistic,
                hasMore: false,
                peerLastReadMessageId: null,
              };
            }
            return {
              messages: [...withoutOptimistic, message],
              hasMore: old?.hasMore ?? false,
              peerLastReadMessageId: old?.peerLastReadMessageId ?? null,
            };
          },
        );
      }

      syncConversationFromMessage(
        queryClient,
        conversationId,
        message,
        currentUserId,
        { markRead: true },
      );

      if (context == null) {
        void queryClient.invalidateQueries({ queryKey: ["conversations"] });
      }
    },
    onError: (_error, _input, context) => {
      if (!conversationId || context == null) return;
      queryClient.setQueryData(
        ["conversation-messages", conversationId],
        context.previousMessages,
      );
      queryClient.setQueryData(["conversations"], context.previousConversations);
    },
  });
}
