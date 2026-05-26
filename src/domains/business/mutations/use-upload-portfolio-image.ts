"use client";

import { useMutation } from "@tanstack/react-query";

type UploadPortfolioImageResponse = {
  url: string;
  error?: string;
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
        throw new Error(data.error || "Could not upload image");
      }
      return data.url;
    },
  });
}
