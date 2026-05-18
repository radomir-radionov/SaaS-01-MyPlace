import { useQuery } from "@tanstack/react-query";
import type {
  BusinessPublic,
  Product,
  MyBusinessRow,
  Service,
  ReviewPublic,
  ReviewSort,
  CatalogSearchResponse,
} from "@/domains/business/schemas";
import { CATALOG_SEARCH_QUERY_MIN } from "@/domains/business/schemas";
import { fetchAPI } from "./api-client";

export function useBusinessBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ["business", slug],
    queryFn: () => fetchAPI<BusinessPublic>(`/businesses/slug/${slug}`),
    enabled: !!slug,
  });
}

export function useBusinessById(id: number | undefined) {
  return useQuery({
    queryKey: ["business", id],
    queryFn: () => fetchAPI<BusinessPublic>(`/businesses/${id}`),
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

export function useProductsByBusinessId(businessId: number | undefined) {
  return useQuery({
    queryKey: ["products", businessId],
    queryFn: () => fetchAPI<Product[]>(`/products?businessId=${businessId}`),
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

export type MyBusinessesResponse = { businesses: MyBusinessRow[] };

export function useMyBusinesses(enabled = true) {
  return useQuery({
    queryKey: ["my-businesses"],
    queryFn: () => fetchAPI<MyBusinessesResponse>("/businesses/mine"),
    enabled,
  });
}

export function useCatalogSearch(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: ["catalog-search", trimmed],
    queryFn: () =>
      fetchAPI<CatalogSearchResponse>(
        `/catalog/search?q=${encodeURIComponent(trimmed)}`,
      ),
    enabled: trimmed.length >= CATALOG_SEARCH_QUERY_MIN,
  });
}
