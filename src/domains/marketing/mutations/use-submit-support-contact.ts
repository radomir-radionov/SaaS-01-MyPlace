"use client";

import { useMutation } from "@tanstack/react-query";

import type { SupportContactBody } from "@/domains/marketing/schemas/contact";

type SubmitResponse = { ok: true; id: number };

export function useSubmitSupportContact() {
  return useMutation({
    mutationFn: async (input: SupportContactBody) => {
      const res = await fetch("/api/marketing/contact", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
      } & Partial<SubmitResponse>;
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit message");
      }
      return data as SubmitResponse;
    },
  });
}
