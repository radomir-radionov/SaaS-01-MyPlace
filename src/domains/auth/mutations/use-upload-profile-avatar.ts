"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import type { PublicUser } from "@/domains/auth/types/public-user";
import { fetchAPI } from "@/shared/lib/api/fetch-api";

export function useUploadProfileAvatar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.set("file", file);

      return fetchAPI<{
        user?: PublicUser;
        avatarUrl?: string;
      }>("/auth/profile/avatar", {
        method: "POST",
        body,
      });
    },
    onSuccess: (data) => {
      if (data.user != null) {
        queryClient.setQueryData(
          authKeys.currentUser(),
          toAuthMeCacheValue(data.user),
        );
      } else {
        void queryClient.invalidateQueries({ queryKey: authKeys.currentUser() });
      }
    },
  });
}
