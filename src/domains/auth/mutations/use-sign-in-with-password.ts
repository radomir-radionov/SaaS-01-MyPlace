"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import { clearUserScopedQueryCache } from "@/domains/auth/queries/user-scoped-query-cache";
import type { PublicUser } from "@/domains/auth/types/public-user";

export function useSignInWithPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      email: string;
      password: string;
      turnstileToken?: string;
    }) => {
      const res = await fetch("/api/auth/sign-in-password", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        user?: PublicUser;
      };
      if (!res.ok) {
        throw new Error(data.error || "Sign-in failed");
      }
      if (!data.user) {
        throw new Error("Failed to load signed-in user");
      }
      return data.user;
    },
    onSuccess: (user) => {
      clearUserScopedQueryCache(queryClient);
      queryClient.setQueryData(
        authKeys.currentUser(),
        toAuthMeCacheValue(user),
      );
      void queryClient.invalidateQueries({ queryKey: authKeys.currentUser() });
    },
  });
}
