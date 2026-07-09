"use client";

import { useMutation } from "@tanstack/react-query";

import { ApiError } from "@/domains/business/queries/api-client";

type UploadPortfolioImageResponse = {
  url?: string;
  error?: string;
  code?: string;
};

export function useUploadPortfolioImage(businessId: number) {
  return useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.set("file", file);

      const res = await fetch(`/api/businesses/${businessId}/portfolio-image`, {
        method: "POST",
        credentials: "include",
        body,
      });
      const data = (await res.json().catch(() => ({}))) as UploadPortfolioImageResponse;
      if (!res.ok) {
        throw new ApiError(data.error || "Could not upload image", res.status, {
          code: typeof data.code === "string" ? data.code : undefined,
        });
      }
      if (!data.url) {
        throw new ApiError("Could not upload image", 500);
      }
      return data.url;
    },
  });
}
