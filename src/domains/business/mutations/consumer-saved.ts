"use client";

import { useMutation } from "@tanstack/react-query";

import { fetchAPI } from "@/domains/business/queries/api-client";

export function useSyncConsumerFavorites() {
  return useMutation({
    mutationFn: (keys: readonly string[]) =>
      fetchAPI<{ keys: string[] }>("/consumer/favorites", {
        method: "PUT",
        body: JSON.stringify({ keys }),
      }),
  });
}

export function useSyncConsumerRequests() {
  return useMutation({
    mutationFn: (payload: {
      keys: readonly string[];
      activeItemKey: string | null;
    }) =>
      fetchAPI<{ keys: string[]; activeItemKey: string | null }>(
        "/consumer/requests",
        {
          method: "PUT",
          body: JSON.stringify(payload),
        },
      ),
  });
}

export function useSyncConsumerFollows() {
  return useMutation({
    mutationFn: (slugs: readonly string[]) =>
      fetchAPI<{ slugs: string[] }>("/consumer/follows", {
        method: "PUT",
        body: JSON.stringify({ slugs }),
      }),
  });
}
