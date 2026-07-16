"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import { clearUserScopedQueryCache } from "@/domains/auth/queries/user-scoped-query-cache";
import { clearBrowserConsumerSavedStateOnSignOut } from "@/shared/lib/user-scoped-consumer-storage";
import { fetchAPI } from "@/shared/lib/api/fetch-api";

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await fetchAPI("/auth/sign-out", {
        method: "POST",
      });
    },
    onSettled: () => {
      clearBrowserConsumerSavedStateOnSignOut();
      clearUserScopedQueryCache(queryClient);
      queryClient.setQueryData(
        authKeys.currentUser(),
        toAuthMeCacheValue(null),
      );
      void queryClient.cancelQueries({ queryKey: authKeys.currentUser() });
    },
  });
}
