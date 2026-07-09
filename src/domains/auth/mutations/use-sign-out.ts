"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import { clearUserScopedQueryCache } from "@/domains/auth/queries/user-scoped-query-cache";

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/auth/sign-out", {
        method: "POST",
        credentials: "include",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Sign-out failed");
      }
    },
    onSettled: () => {
      clearUserScopedQueryCache(queryClient);
      queryClient.setQueryData(
        authKeys.currentUser(),
        toAuthMeCacheValue(null),
      );
      void queryClient.cancelQueries({ queryKey: authKeys.currentUser() });
    },
  });
}
