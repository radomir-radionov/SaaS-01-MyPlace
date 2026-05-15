"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { authKeys } from "@/domains/auth/queries/keys";

import type { SignUpRequestBody } from "@/domains/auth/schemas";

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
      };
      if (!res.ok) {
        throw new Error(data.error || "Sign-up failed");
      }
      return Boolean(data.hasSession);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.currentUser() });
    },
  });
}
