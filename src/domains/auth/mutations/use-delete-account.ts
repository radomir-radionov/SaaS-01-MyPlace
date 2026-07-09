"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import {
  clearUserScopedQueryCache,
  invalidatePublicCatalogQueryCache,
} from "@/domains/auth/queries/user-scoped-query-cache";

export function useDeleteAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/auth/account", {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not delete account");
      }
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
