import { QueryClient, dehydrate, type DehydratedState } from "@tanstack/react-query";

import {
  catalogFacetsQueryKey,
  catalogPagesInfiniteQueryKey,
  getCatalogPagesNextPageParam,
} from "@/domains/business/queries/catalog-query-keys";
import {
  getCachedCatalogFacets,
  getCachedCatalogPages,
} from "@/domains/business/server/cached-public-catalog-reads";
import {
  CATALOG_HOME_PAGE_SIZE,
  CATALOG_SEARCH_QUERY_MIN,
  catalogSearchKindValues,
  type CatalogPagesResponse,
  type CatalogSearchKind,
} from "@/domains/business/schemas";

export type HomeCatalogPrefetchOptions = Readonly<{
  kind?: CatalogSearchKind;
  category?: readonly string[];
  location?: readonly string[];
}>;

type SearchParams = Record<string, string | string[] | undefined>;

function parseMultiValueParam(
  searchParams: SearchParams,
  key: string,
): string[] {
  const raw = searchParams[key];
  if (raw == null) return [];
  const values = Array.isArray(raw) ? raw : [raw];
  return values
    .flatMap((entry) => entry.split(","))
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseCatalogKindParam(value: string | undefined): CatalogSearchKind {
  if (
    value &&
    (catalogSearchKindValues as readonly string[]).includes(value)
  ) {
    return value as CatalogSearchKind;
  }
  return "businesses";
}

/** Maps URL search params to browse prefetch options; returns null when search mode is active. */
export function parseHomeCatalogPrefetchParams(
  searchParams: SearchParams,
): HomeCatalogPrefetchOptions | null {
  const qRaw = searchParams.q;
  const q = (Array.isArray(qRaw) ? qRaw[0] : qRaw)?.trim() ?? "";
  if (q.length >= CATALOG_SEARCH_QUERY_MIN) return null;

  return {
    kind: parseCatalogKindParam(
      Array.isArray(searchParams.kind) ? searchParams.kind[0] : searchParams.kind,
    ),
    category: parseMultiValueParam(searchParams, "category"),
    location: parseMultiValueParam(searchParams, "location"),
  };
}

/** Seeds TanStack Query for the default home browse grid (ISR/RSC). */
export async function prefetchHomeCatalog(
  options: HomeCatalogPrefetchOptions | null,
): Promise<DehydratedState> {
  if (options == null) {
    return dehydrate(new QueryClient());
  }

  const kind = options.kind ?? "businesses";
  const category = [...(options.category ?? [])];
  const location = [...(options.location ?? [])];
  const limit = CATALOG_HOME_PAGE_SIZE;
  const queryClient = new QueryClient();

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: catalogFacetsQueryKey(),
      queryFn: () => getCachedCatalogFacets(),
    }),
    queryClient.prefetchInfiniteQuery({
      queryKey: catalogPagesInfiniteQueryKey(kind, category, location, limit),
      initialPageParam: 0,
      queryFn: ({ pageParam }) =>
        getCachedCatalogPages({
          kind,
          category: category.length > 0 ? category : undefined,
          location: location.length > 0 ? location : undefined,
          limit,
          offset: pageParam * limit,
        }),
      getNextPageParam: (
        lastPage: CatalogPagesResponse,
        allPages: CatalogPagesResponse[],
      ) => getCatalogPagesNextPageParam(lastPage, allPages, kind, limit),
    }),
  ]);

  return dehydrate(queryClient);
}
