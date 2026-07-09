"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clearUserScopedQueryCache } from "@/domains/auth/queries/user-scoped-query-cache";

export function useSignInWithGoogle() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      locale: string;
      next?: string;
      acceptedPrivacyPolicy?: true;
      acceptedTermsOfService?: true;
    }) => {
      const res = await fetch("/api/auth/sign-in-google", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        url?: string;
      };
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Could not start Google sign-in");
      }
      return data.url;
    },
    onSuccess: (url) => {
      clearUserScopedQueryCache(queryClient);
      window.location.assign(url);
    },
  });
}
