"use client";

import { useMutation } from "@tanstack/react-query";
import { useLocale } from "next-intl";

import type {
  ContentReportBody,
  ContentReportTarget,
} from "@/domains/marketing/schemas/report";
import { fetchAPI } from "@/shared/lib/api/fetch-api";

type SubmitResponse = { ok: true; id: number };

export type SubmitContentReportInput = ContentReportTarget & {
  reason: ContentReportBody["reason"];
  details?: string;
};

export function useSubmitContentReport() {
  const locale = useLocale();

  return useMutation({
    mutationFn: async (input: SubmitContentReportInput) => {
      return fetchAPI<SubmitResponse>("/marketing/report", {
        method: "POST",
        body: JSON.stringify({ ...input, locale }),
      });
    },
  });
}
