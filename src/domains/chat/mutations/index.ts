import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  ConversationMessage,
  ConversationThread,
  CreateConversationBody,
  SendMessageInput,
} from "@/domains/chat/schemas";
import { NO_BUSINESS_OWNER_ERROR } from "@/domains/chat/schemas";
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

export function useSendConversationMessage(conversationId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SendMessageInput) => {
      if (!conversationId) {
        throw new ChatApiError("Conversation not selected.");
      }
      return postConversationMessage(conversationId, input);
    },
    onSuccess: () => {
      if (!conversationId) return;
      void queryClient.invalidateQueries({
        queryKey: ["conversation-messages", conversationId],
      });
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}
