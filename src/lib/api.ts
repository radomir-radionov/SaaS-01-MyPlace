import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Business, Service, Good, ReviewPublic, CreateReviewBody } from "@shared/schema";
import type { ReviewSort } from "@shared/schema";

const API_BASE = "/api";

async function fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(errorData.error || "Request failed");
  }

  return res.json();
}

export function useBusinessBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ["business", slug],
    queryFn: () => fetchAPI<Business>(`/businesses/slug/${slug}`),
    enabled: !!slug,
  });
}

export function useBusinessById(id: number | undefined) {
  return useQuery({
    queryKey: ["business", id],
    queryFn: () => fetchAPI<Business>(`/businesses/${id}`),
    enabled: !!id,
  });
}

export function useServicesByBusinessId(businessId: number | undefined) {
  return useQuery({
    queryKey: ["services", businessId],
    queryFn: () => fetchAPI<Service[]>(`/services?businessId=${businessId}`),
    enabled: !!businessId,
  });
}

export function useGoodsByBusinessId(businessId: number | undefined) {
  return useQuery({
    queryKey: ["goods", businessId],
    queryFn: () => fetchAPI<Good[]>(`/goods?businessId=${businessId}`),
    enabled: !!businessId,
  });
}

export type BusinessReviewsPayload = {
  averageRating: number | null;
  totalCount: number;
  reviews: ReviewPublic[];
};

export function useBusinessReviews(
  businessId: number | undefined,
  options: { sort: ReviewSort; limit: number; offset: number },
) {
  const { sort, limit, offset } = options;
  return useQuery({
    queryKey: ["reviews", businessId, sort, limit, offset],
    queryFn: () =>
      fetchAPI<BusinessReviewsPayload>(
        `/businesses/${businessId}/reviews?sort=${sort}&limit=${limit}&offset=${offset}`,
      ),
    enabled: !!businessId,
  });
}

export function useSubmitBusinessReview(businessId: number | undefined, slug: string) {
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

