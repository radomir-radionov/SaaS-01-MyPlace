"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toAuthMeCacheValue } from "@/domains/auth/queries/auth-me-cache";
import { authKeys } from "@/domains/auth/queries/keys";
import type { PublicUser } from "@/domains/auth/types/public-user";

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      name?: string;
      accountKind?: "client" | "owner";
    }) => {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        user?: PublicUser;
      };
      if (!res.ok) {
        throw new Error(data.error || "Could not update profile");
      }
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
