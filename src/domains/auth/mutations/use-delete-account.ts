"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import {
  clearUserScopedQueryCache,
  invalidatePublicCatalogQueryCache,
} from "@/domains/auth/queries/user-scoped-query-cache";
import { fetchAPI } from "@/shared/lib/api/fetch-api";

export function useDeleteAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await fetchAPI("/auth/account", {
        method: "DELETE",
      });
    },
    onSettled: () => {
      clearUserScopedQueryCache(queryClient);
      invalidatePublicCatalogQueryCache(queryClient);
      queryClient.setQueryData(
        authKeys.currentUser(),
        toAuthMeCacheValue(null),
      );
      void queryClient.cancelQueries({ queryKey: authKeys.currentUser() });
    },
  });
}
