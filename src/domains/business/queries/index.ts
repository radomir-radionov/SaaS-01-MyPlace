import { useQuery } from "@tanstack/react-query";
import type { OwnerSubscriptionSummary } from "@/domains/auth/owner-subscription-limits";
import type {
  BusinessPublic,
  Product,
  MyBusinessRow,
  Service,
  ReviewPublic,
  ReviewSort,
  CatalogSearchResponse,
  CatalogFacetsResponse,
  CatalogPagesResponse,
  CatalogSearchKind,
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

export type DemoPageClaimStatus = "available" | "owned_by_you" | "taken";

export type MyBusinessesResponse = {
  businesses: MyBusinessRow[];
  demoPage: {
    slug: string;
    claimStatus: DemoPageClaimStatus;
  };
  subscription: OwnerSubscriptionSummary | null;
};

export function useMyBusinesses(enabled = true) {
  return useQuery({
    queryKey: ["my-businesses"],
    queryFn: () => fetchAPI<MyBusinessesResponse>("/businesses/mine"),
    enabled,
  });
}

export type CatalogSearchParams = {
  query: string;
  kind?: CatalogSearchKind;
  category?: string;
  location?: string;
};

export type CatalogBrowseParams = {
  kind?: CatalogSearchKind;
  category?: string;
  location?: string;
};

function buildCatalogSearchUrl({
  query,
  kind = "all",
  category,
  location,
}: CatalogSearchParams): string {
  const params = new URLSearchParams();
  params.set("q", query.trim());
  if (kind !== "all") params.set("kind", kind);
  if (category?.trim()) params.set("category", category.trim());
  if (location?.trim()) params.set("location", location.trim());
  return `/catalog/search?${params.toString()}`;
}

function buildCatalogPagesUrl({
  kind = "all",
  category,
  location,
}: CatalogBrowseParams): string {
  const params = new URLSearchParams();
  if (kind !== "all") params.set("kind", kind);
  if (category?.trim()) params.set("category", category.trim());
  if (location?.trim()) params.set("location", location.trim());
  const qs = params.toString();
  return qs ? `/catalog/pages?${qs}` : "/catalog/pages";
}

export function useCatalogFacets() {
  return useQuery({
    queryKey: ["catalog-facets"],
    queryFn: () => fetchAPI<CatalogFacetsResponse>("/catalog/facets"),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCatalogSearch({
  query,
  kind = "all",
  category,
  location,
}: CatalogSearchParams) {
  const trimmed = query.trim();
  const categoryKey = category?.trim() || "";
  const locationKey = location?.trim() || "";
  return useQuery({
    queryKey: ["catalog-search", trimmed, kind, categoryKey, locationKey],
    queryFn: () =>
      fetchAPI<CatalogSearchResponse>(
        buildCatalogSearchUrl({
          query: trimmed,
          kind,
          category: categoryKey,
          location: locationKey,
        }),
      ),
    enabled: trimmed.length >= CATALOG_SEARCH_QUERY_MIN,
  });
}

export function useCatalogPages({
  kind = "all",
  category,
  location,
  enabled = true,
}: CatalogBrowseParams & { enabled?: boolean } = {}) {
  const categoryKey = category?.trim() || "";
  const locationKey = location?.trim() || "";
  return useQuery({
    queryKey: ["catalog-pages", kind, categoryKey, locationKey],
    queryFn: () =>
      fetchAPI<CatalogPagesResponse>(
        buildCatalogPagesUrl({
          kind,
          category: categoryKey,
          location: locationKey,
        }),
      ),
    staleTime: 60 * 1000,
    enabled,
  });
}
