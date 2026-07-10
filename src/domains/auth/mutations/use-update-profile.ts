"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import type { PublicUser } from "@/domains/auth/types/public-user";
import { fetchAPI } from "@/shared/lib/api/fetch-api";

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      name?: string;
      accountKind?: "client" | "owner";
    }) => {
      const data = await fetchAPI<{ user?: PublicUser }>("/auth/profile", {
        method: "PATCH",
        body: JSON.stringify(input),
      });
      return data.user;
    },
    onSuccess: (user) => {
      if (user != null) {
        queryClient.setQueryData(
          authKeys.currentUser(),
          toAuthMeCacheValue(user),
        );
      } else {
        void queryClient.invalidateQueries({ queryKey: authKeys.currentUser() });
      }
      void queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
    },
  });
}
