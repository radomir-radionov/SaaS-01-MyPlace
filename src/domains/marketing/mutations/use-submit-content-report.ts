"use client";

import { useMutation } from "@tanstack/react-query";
import { useLocale } from "next-intl";

import type {
  ContentReportBody,
  ContentReportTarget,
} from "@/domains/marketing/schemas/report";

type SubmitResponse = { ok: true; id: number };

export type SubmitContentReportInput = ContentReportTarget & {
  reason: ContentReportBody["reason"];
  details?: string;
};

export function useSubmitContentReport() {
  const locale = useLocale();

  return useMutation({
    mutationFn: async (input: SubmitContentReportInput) => {
      const res = await fetch("/api/marketing/report", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, locale }),
      });
      const data = (await res.json().catch(() => ({}))) as SubmitResponse & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit report");
      }
      return data;
    },
  });
}
