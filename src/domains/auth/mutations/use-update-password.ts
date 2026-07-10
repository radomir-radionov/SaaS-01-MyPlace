"use client";

import { useMutation } from "@tanstack/react-query";

import { fetchAPI } from "@/shared/lib/api/fetch-api";

export function useUpdatePassword() {
  return useMutation({
    mutationFn: async (input: { password: string }) => {
      await fetchAPI("/auth/update-password", {
        method: "POST",
        body: JSON.stringify(input),
      });
    },
  });
}
