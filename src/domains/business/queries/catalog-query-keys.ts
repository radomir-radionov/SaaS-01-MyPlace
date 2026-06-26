import {
  CATALOG_HOME_PAGE_SIZE,
  type CatalogSearchKind,
  type CatalogSearchResponse,
} from "@/domains/business/schemas";

export function catalogFacetsQueryKey() {
  return ["catalog-facets"] as const;
}

export function catalogPagesInfiniteQueryKey(
  kind: CatalogSearchKind = "businesses",
  category: readonly string[] = [],
  location: readonly string[] = [],
  limit = CATALOG_HOME_PAGE_SIZE,
) {
  return [
    "catalog-pages",
    kind,
    category.join("|"),
    location.join("|"),
    limit,
  ] as const;
}

export function catalogSearchInfiniteQueryKey(
  query: string,
  kind: CatalogSearchKind = "all",
  category: readonly string[] = [],
  location: readonly string[] = [],
  limit = CATALOG_HOME_PAGE_SIZE,
) {
  return [
    "catalog-search",
    query.trim(),
    kind,
    category.join("|"),
    location.join("|"),
    limit,
  ] as const;
}

export function catalogPageCountForKind(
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

export function getCatalogPagesNextPageParam(
  lastPage: CatalogSearchResponse,
  allPages: CatalogSearchResponse[],
  kind: CatalogSearchKind,
  limit: number,
): number | undefined {
  return catalogPageCountForKind(lastPage, kind) < limit
    ? undefined
    : allPages.length;
}
