"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { authKeys } from "@/domains/auth/queries/keys";
import { fetchAPI } from "@/shared/lib/api/fetch-api";

export function useRecordPrivacyConsent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await fetchAPI("/auth/privacy-consent", {
        method: "POST",
        body: JSON.stringify({ acceptedPrivacyPolicy: true }),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authKeys.currentUser() });
    },
  });
}
