import { unstable_cache } from "next/cache";

import type {
  CatalogBrowseOptions,
  CatalogFacetsResponse,
  CatalogPagesResponse,
} from "@/domains/business/schemas";
import {
  CATALOG_FACETS_CACHE_TAG,
  CATALOG_PAGES_CACHE_TAG,
  PUBLIC_CATALOG_REVALIDATE_SECONDS,
  PUBLIC_HOME_REVALIDATE_SECONDS,
} from "@/shared/lib/revalidation/public-catalog.constants";

import {
  listPublicCatalogCategories,
  listPublicCatalogPages,
} from "./index";

export const getCachedCatalogFacets = unstable_cache(
  (): Promise<CatalogFacetsResponse> => listPublicCatalogCategories(),
  [CATALOG_FACETS_CACHE_TAG],
  {
    revalidate: PUBLIC_HOME_REVALIDATE_SECONDS,
    tags: [CATALOG_FACETS_CACHE_TAG],
  },
);

function catalogPagesCacheKey(options: CatalogBrowseOptions): string {
  const kind = options.kind ?? "businesses";
  const category = options.category?.join("\0") ?? "";
  const location = options.location?.join("\0") ?? "";
  const limit = options.limit ?? "";
  const offset = options.offset ?? 0;
  return `${kind}|${category}|${location}|${limit}|${offset}`;
}

export function getCachedCatalogPages(
  options: CatalogBrowseOptions = {},
): Promise<CatalogPagesResponse> {
  return unstable_cache(
    () => listPublicCatalogPages(options),
    [CATALOG_PAGES_CACHE_TAG, catalogPagesCacheKey(options)],
    {
      revalidate: PUBLIC_CATALOG_REVALIDATE_SECONDS,
      tags: [CATALOG_PAGES_CACHE_TAG],
    },
  )();
}
