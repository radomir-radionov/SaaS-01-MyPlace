"use client";

import { useMutation } from "@tanstack/react-query";

import { fetchAPI } from "@/shared/lib/api/fetch-api";

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (input: {
      email: string;
      locale: string;
      turnstileToken?: string;
    }) => {
      await fetchAPI("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
  });
}
