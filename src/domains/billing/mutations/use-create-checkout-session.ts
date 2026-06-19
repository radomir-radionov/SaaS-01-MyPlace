"use client";

import { useMutation } from "@tanstack/react-query";

import type { BillingPeriod } from "@/domains/billing/types";

type CheckoutSessionInput = Readonly<{
  period: BillingPeriod;
  locale: "en" | "ru";
}>;

export function useCreateCheckoutSession() {
  return useMutation({
    mutationFn: async (input: CheckoutSessionInput) => {
      const res = await fetch("/api/billing/checkout", {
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
        throw new Error(data.error || "Could not start checkout");
      }
      return data.url;
    },
  });
}
