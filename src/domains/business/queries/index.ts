import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { OwnerSubscriptionSummary } from "@/domains/auth/owner-subscription-limits";
import type {
  BusinessPublic,
  Product,
  MyBusinessRow,
  Service,
  ReviewPublic,
  ReviewSort,
  ReviewItemKind,
  CatalogSearchResponse,
  CatalogFacetsResponse,
  CatalogPagesResponse,
  CatalogSearchKind,
} from "@/domains/business/schemas";
import {
  CATALOG_HOME_PAGE_SIZE,
  CATALOG_SEARCH_QUERY_MIN,
} from "@/domains/business/schemas";
import { fetchAPI } from "./api-client";

const BUSINESS_CATALOG_PAGE_SIZE = 40;

export function useBusinessBySlug(
  slug: string | undefined,
  options: { initialData?: BusinessPublic } = {},
) {
  return useQuery({
    queryKey: ["business", slug],
    queryFn: () => fetchAPI<BusinessPublic>(`/businesses/slug/${slug}`),
    enabled: !!slug,
    initialData: options.initialData,
  });
}

export function useBusinessById(id: number | undefined) {
  return useQuery({
    queryKey: ["business", id],
    queryFn: () => fetchAPI<BusinessPublic>(`/businesses/${id}`),
    enabled: !!id,
  });
}

export function useServicesByBusinessId(
  businessId: number | undefined,
  options: { initialData?: Service[] } = {},
) {
  return useQuery({
    queryKey: ["services", businessId],
    queryFn: () => fetchAPI<Service[]>(`/services?businessId=${businessId}`),
    enabled: !!businessId,
    initialData: options.initialData,
  });
}

export function useProductsByBusinessId(
  businessId: number | undefined,
  options: { initialData?: Product[] } = {},
) {
  return useQuery({
    queryKey: ["products", businessId],
    queryFn: () => fetchAPI<Product[]>(`/products?businessId=${businessId}`),
    enabled: !!businessId,
    initialData: options.initialData,
  });
}

export function useInfiniteServicesByBusinessId(
  businessId: number | undefined,
  options: {
    enabled?: boolean;
    limit?: number;
    initialData?: Service[];
  } = {},
) {
  const { enabled = true, limit = BUSINESS_CATALOG_PAGE_SIZE, initialData } =
    options;
  return useInfiniteQuery({
    queryKey: ["services", businessId, "infinite", limit],
    enabled: !!businessId && enabled,
    initialPageParam: 0,
    initialData: initialData
      ? { pages: [initialData], pageParams: [0] }
      : undefined,
    queryFn: ({ pageParam }) =>
      fetchAPI<Service[]>(
        `/services?businessId=${businessId}&limit=${limit}&offset=${pageParam * limit}`,
      ),
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length < limit ? undefined : allPages.length,
  });
}

export function useInfiniteProductsByBusinessId(
  businessId: number | undefined,
  options: {
    enabled?: boolean;
    limit?: number;
    initialData?: Product[];
  } = {},
) {
  const { enabled = true, limit = BUSINESS_CATALOG_PAGE_SIZE, initialData } =
    options;
  return useInfiniteQuery({
    queryKey: ["products", businessId, "infinite", limit],
    enabled: !!businessId && enabled,
    initialPageParam: 0,
    initialData: initialData
      ? { pages: [initialData], pageParams: [0] }
      : undefined,
    queryFn: ({ pageParam }) =>
      fetchAPI<Product[]>(
        `/products?businessId=${businessId}&limit=${limit}&offset=${pageParam * limit}`,
      ),
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length < limit ? undefined : allPages.length,
  });
}

export type BusinessReviewsPayload = {
  averageRating: number | null;
  totalCount: number;
  reviews: ReviewPublic[];
};

export function useBusinessReviews(
  businessId: number | undefined,
  options: {
    sort: ReviewSort;
    limit: number;
    offset: number;
    itemKind?: ReviewItemKind;
    itemId?: number;
  },
) {
  const { sort, limit, offset, itemKind, itemId } = options;
  return useQuery({
    queryKey: [
      "reviews",
      businessId,
      itemKind ?? null,
      itemId ?? null,
      sort,
      limit,
      offset,
    ],
    queryFn: () => {
      const params = new URLSearchParams();
      params.set("sort", sort);
      params.set("limit", String(limit));
      params.set("offset", String(offset));
      if (itemKind && itemId) {
        params.set("itemKind", itemKind);
        params.set("itemId", String(itemId));
      }
      return fetchAPI<BusinessReviewsPayload>(
        `/businesses/${businessId}/reviews?${params.toString()}`,
      );
    },
    enabled: !!businessId,
  });
}

export type BusinessFollowersCountPayload = { count: number };

export function useBusinessFollowersCount(
  businessId: number | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ["business-followers", businessId],
    queryFn: () =>
      fetchAPI<BusinessFollowersCountPayload>(
        `/businesses/${businessId}/followers`,
      ),
    enabled: options?.enabled !== false && !!businessId,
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
  category?: string[];
  location?: string[];
};

export type CatalogBrowseParams = {
  kind?: CatalogSearchKind;
  category?: string[];
  location?: string[];
  limit?: number;
};

type CatalogPagedParams = {
  limit?: number;
  offset: number;
};

function appendCatalogFilterParams(
  params: URLSearchParams,
  category?: string[],
  location?: string[],
) {
  for (const entry of category ?? []) {
    const trimmed = entry.trim();
    if (trimmed) params.append("category", trimmed);
  }
  for (const entry of location ?? []) {
    const trimmed = entry.trim();
    if (trimmed) params.append("location", trimmed);
  }
}

function appendCatalogPaginationParams(
  params: URLSearchParams,
  pagination: CatalogPagedParams,
) {
  params.set("limit", String(pagination.limit ?? CATALOG_HOME_PAGE_SIZE));
  params.set("offset", String(pagination.offset));
}

function buildCatalogSearchUrl({
  query,
  kind = "all",
  category,
  location,
  limit,
  offset,
}: CatalogSearchParams & CatalogPagedParams): string {
  const params = new URLSearchParams();
  params.set("q", query.trim());
  if (kind !== "all") params.set("kind", kind);
  appendCatalogFilterParams(params, category, location);
  appendCatalogPaginationParams(params, { limit, offset });
  return `/catalog/search?${params.toString()}`;
}

function buildCatalogPagesUrl({
  kind = "all",
  category,
  location,
  limit,
  offset,
}: CatalogBrowseParams & CatalogPagedParams): string {
  const params = new URLSearchParams();
  if (kind !== "all") params.set("kind", kind);
  appendCatalogFilterParams(params, category, location);
  appendCatalogPaginationParams(params, { limit, offset });
  return `/catalog/pages?${params.toString()}`;
}

export function mergeCatalogSearchPages(
  pages: CatalogSearchResponse[],
): CatalogSearchResponse {
  const businessIds = new Set<number>();
  const serviceKeys = new Set<string>();
  const productKeys = new Set<string>();
  const businesses: CatalogSearchResponse["businesses"] = [];
  const services: CatalogSearchResponse["services"] = [];
  const products: CatalogSearchResponse["products"] = [];

  for (const page of pages) {
    for (const business of page.businesses) {
      if (businessIds.has(business.id)) continue;
      businessIds.add(business.id);
      businesses.push(business);
    }
    for (const hit of page.services) {
      const key = `${hit.business.id}:${hit.service.id}`;
      if (serviceKeys.has(key)) continue;
      serviceKeys.add(key);
      services.push(hit);
    }
    for (const hit of page.products) {
      const key = `${hit.business.id}:${hit.product.id}`;
      if (productKeys.has(key)) continue;
      productKeys.add(key);
      products.push(hit);
    }
  }

  return { businesses, services, products };
}

function catalogPageCountForKind(
  page: CatalogSearchResponse,
  kind: CatalogSearchKind,
): number {
  if (kind === "businesses") return page.businesses.length;
  if (kind === "services") return page.services.length;
  if (kind === "products") return page.products.length;
  return (
    page.businesses.length + page.services.length + page.products.length
  );
}

export function useCatalogFacets() {
  return useQuery({
    queryKey: ["catalog-facets"],
    queryFn: () => fetchAPI<CatalogFacetsResponse>("/catalog/facets"),
    staleTime: 5 * 60 * 1000,
  });
}

export function useInfiniteCatalogSearch({
  query,
  kind = "all",
  category,
  location,
  limit = CATALOG_HOME_PAGE_SIZE,
}: CatalogSearchParams & { limit?: number }) {
  const trimmed = query.trim();
  const categoryKey = (category ?? []).join("|");
  const locationKey = (location ?? []).join("|");
  return useInfiniteQuery({
    queryKey: [
      "catalog-search",
      trimmed,
      kind,
      categoryKey,
      locationKey,
      limit,
    ],
    queryFn: ({ pageParam }) =>
      fetchAPI<CatalogSearchResponse>(
        buildCatalogSearchUrl({
          query: trimmed,
          kind,
          category,
          location,
          limit,
          offset: pageParam * limit,
        }),
      ),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      catalogPageCountForKind(lastPage, kind) < limit
        ? undefined
        : allPages.length,
    enabled: trimmed.length >= CATALOG_SEARCH_QUERY_MIN,
  });
}

export function useInfiniteCatalogPages({
  kind = "all",
  category,
  location,
  enabled = true,
  limit = CATALOG_HOME_PAGE_SIZE,
}: CatalogBrowseParams & { enabled?: boolean } = {}) {
  const categoryKey = (category ?? []).join("|");
  const locationKey = (location ?? []).join("|");
  return useInfiniteQuery({
    queryKey: ["catalog-pages", kind, categoryKey, locationKey, limit],
    queryFn: ({ pageParam }) =>
      fetchAPI<CatalogPagesResponse>(
        buildCatalogPagesUrl({
          kind,
          category,
          location,
          limit,
          offset: pageParam * limit,
        }),
      ),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      catalogPageCountForKind(lastPage, kind) < limit
        ? undefined
        : allPages.length,
    staleTime: 60 * 1000,
    enabled,
  });
}
