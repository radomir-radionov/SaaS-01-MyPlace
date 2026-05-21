import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  ConversationMessage,
  ConversationThread,
  CreateConversationBody,
  SendMessageInput,
} from "@/domains/chat/schemas";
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
    mutationFn: (body: CreateConversationBody) =>
      fetchChatAPI<ConversationThread>("/conversations", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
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
