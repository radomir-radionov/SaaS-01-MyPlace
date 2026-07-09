"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import type { PublicUser } from "@/domains/auth/types/public-user";

export function useUploadProfileAvatar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.set("file", file);

      const res = await fetch("/api/auth/profile/avatar", {
        method: "POST",
        credentials: "include",
        body,
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        user?: PublicUser;
        avatarUrl?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Could not upload image");
      }
      return data;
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
