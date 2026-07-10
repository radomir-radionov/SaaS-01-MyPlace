"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { clearUserScopedQueryCache } from "@/domains/auth/queries/user-scoped-query-cache";
import { fetchAPI } from "@/shared/lib/api/fetch-api";

export function useSignInWithGoogle() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      locale: string;
      next?: string;
      acceptedPrivacyPolicy?: true;
      acceptedTermsOfService?: true;
    }) => {
      const data = await fetchAPI<{ url?: string }>("/auth/sign-in-google", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (!data.url) {
        throw new Error("Could not start Google sign-in");
      }
      return data.url;
    },
    onSuccess: (url) => {
      clearUserScopedQueryCache(queryClient);
      window.location.assign(url);
    },
  });
}
