"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import { clearUserScopedQueryCache } from "@/domains/auth/queries/user-scoped-query-cache";
import { clearBrowserConsumerSavedStateForUser } from "@/shared/lib/user-scoped-consumer-storage";

import type { SignUpRequestBody } from "@/domains/auth/schemas";
import type { PublicUser } from "@/domains/auth/types/public-user";

export function useSignUp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SignUpRequestBody) => {
      const res = await fetch("/api/auth/sign-up", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        hasSession?: boolean;
        user?: PublicUser | null;
      };
      if (!res.ok) {
        throw new Error(data.error || "Sign-up failed");
      }
      return {
        hasSession: Boolean(data.hasSession),
        user: data.user ?? null,
      };
    },
    onSuccess: ({ user }) => {
      clearUserScopedQueryCache(queryClient);
      if (user) {
        clearBrowserConsumerSavedStateForUser(user.id);
        queryClient.setQueryData(
          authKeys.currentUser(),
          toAuthMeCacheValue(user),
        );
      }
      void queryClient.invalidateQueries({ queryKey: authKeys.currentUser() });
    },
  });
}
