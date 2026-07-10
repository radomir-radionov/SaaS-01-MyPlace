"use client";

import { useMutation } from "@tanstack/react-query";

type UploadReviewImageResponse = {
  url: string;
  error?: string;
};

export function useUploadReviewImage(businessId: number) {
  return useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.set("file", file);

      const res = await fetch(`/api/businesses/${businessId}/reviews/image`, {
        method: "POST",
        credentials: "include",
        body,
      });
      const data = (await res.json().catch(() => ({}))) as UploadReviewImageResponse;
      if (!res.ok) {
        throw new Error(data.error || "Could not upload image");
      }
      return data.url;
    },
  });
}
