import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReviewPublic, CreateReviewBody } from "@/domains/business/schemas";
import { fetchAPI } from "../queries/api-client";

export function useSubmitBusinessReview(
  businessId: number | undefined,
  slug: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateReviewBody) =>
      fetchAPI<ReviewPublic>(`/businesses/${businessId}/reviews`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      if (businessId == null) return;
      void queryClient.invalidateQueries({ queryKey: ["reviews", businessId] });
      void queryClient.invalidateQueries({ queryKey: ["business", slug] });
    },
  });
}
