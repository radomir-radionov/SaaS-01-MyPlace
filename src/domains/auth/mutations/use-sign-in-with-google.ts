"use client";

import { useMutation } from "@tanstack/react-query";

export function useSignInWithGoogle() {
  return useMutation({
    mutationFn: async (input: {
      locale: string;
      next?: string;
      acceptedPrivacyPolicy?: true;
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
      window.location.assign(url);
    },
  });
}
