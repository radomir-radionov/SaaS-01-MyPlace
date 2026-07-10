"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { SupportMessageDto } from "@/domains/marketing/schemas/support-messages";
import { fetchAPI } from "@/shared/lib/api/fetch-api";

export type SupportMessagesListResponse = {
  messages: SupportMessageDto[];
};

export type SupportMessageResponse = {
  message: SupportMessageDto;
};

export const supportMessagesQueryKey = [
  "marketing",
  "support-messages",
] as const;

export function useSupportMessages(options?: {
  limit?: number;
  category?: "contact" | "report";
  unreadOnly?: boolean;
  enabled?: boolean;
}) {
  const limit = options?.limit ?? 50;
  const category = options?.category;
  const unreadOnly = options?.unreadOnly;
  const enabled = options?.enabled ?? true;

  return useQuery({
    queryKey: [...supportMessagesQueryKey, { limit, category, unreadOnly }],
    enabled,
    queryFn: () => {
      const params = new URLSearchParams();
      params.set("limit", String(limit));
      if (category) params.set("category", category);
      if (unreadOnly) params.set("unreadOnly", "true");
      return fetchAPI<SupportMessagesListResponse>(
        `/marketing/support-messages?${params.toString()}`,
      );
    },
  });
}

export function useMarkSupportMessageRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      fetchAPI<SupportMessageResponse>(`/marketing/support-messages/${id}`, {
        method: "PATCH",
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: supportMessagesQueryKey });
    },
  });
}
