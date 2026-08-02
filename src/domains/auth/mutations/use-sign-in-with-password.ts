"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import { clearUserScopedQueryCache } from "@/domains/auth/queries/user-scoped-query-cache";
import { broadcastAuthSessionChanged } from "@/domains/auth/lib/auth-session-broadcast";
import type { PublicUser } from "@/domains/auth/types/public-user";
import { fetchAPI } from "@/shared/lib/api/fetch-api";

export function useSignInWithPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      email: string;
      password: string;
      turnstileToken?: string;
    }) => {
      const data = await fetchAPI<{ user?: PublicUser }>(
        "/auth/sign-in-password",
        {
          method: "POST",
          body: JSON.stringify(input),
        },
      );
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
      broadcastAuthSessionChanged();
      void queryClient.invalidateQueries({ queryKey: authKeys.currentUser() });
    },
  });
}
