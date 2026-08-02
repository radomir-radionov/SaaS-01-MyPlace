"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import { clearUserScopedQueryCache } from "@/domains/auth/queries/user-scoped-query-cache";
import { broadcastAuthSessionChanged } from "@/domains/auth/lib/auth-session-broadcast";
import type { SignUpRequestBody } from "@/domains/auth/schemas";
import type { PublicUser } from "@/domains/auth/types/public-user";
import { fetchAPI } from "@/shared/lib/api/fetch-api";

export function useSignUp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SignUpRequestBody) => {
      const data = await fetchAPI<{
        hasSession?: boolean;
        user?: PublicUser | null;
      }>("/auth/sign-up", {
        method: "POST",
        body: JSON.stringify(input),
      });
      return {
        hasSession: Boolean(data.hasSession),
        user: data.user ?? null,
      };
    },
    onSuccess: ({ user }) => {
      clearUserScopedQueryCache(queryClient);
      if (user) {
        queryClient.setQueryData(
          authKeys.currentUser(),
          toAuthMeCacheValue(user),
        );
      }
      broadcastAuthSessionChanged();
      void queryClient.invalidateQueries({ queryKey: authKeys.currentUser() });
    },
  });
}
