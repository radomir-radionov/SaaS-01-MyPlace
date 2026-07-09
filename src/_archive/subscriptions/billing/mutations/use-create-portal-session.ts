"use client";

import { useMutation } from "@tanstack/react-query";

type PortalSessionInput = Readonly<{
  locale: "en" | "ru";
}>;

export function useCreatePortalSession() {
  return useMutation({
    mutationFn: async (input: PortalSessionInput) => {
      const res = await fetch("/api/billing/portal", {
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
        throw new Error(data.error || "Could not update billing subscription");
      }
      return data.url;
    },
  });
}
