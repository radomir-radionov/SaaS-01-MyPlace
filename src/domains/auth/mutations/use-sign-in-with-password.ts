"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { authKeys } from "@/domains/auth/queries/keys";
import type { PublicUser } from "@/domains/auth/types/public-user";

export function useSignInWithPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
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
      queryClient.setQueryData(authKeys.currentUser(), user);
      void queryClient.invalidateQueries({ queryKey: authKeys.currentUser() });
    },
  });
}
