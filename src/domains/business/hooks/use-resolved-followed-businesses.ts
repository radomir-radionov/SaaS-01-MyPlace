"use client";

import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import type { BusinessPublic } from "@/domains/business/schemas";
import {
  ApiError,
  fetchAPI,
} from "@/domains/business/queries/api-client";
import { resolvedFollowQueryKey } from "@/domains/business/queries/resolved-follow-query";

const MAX_FOLLOWS = 50;

export type ResolvedFollowedBusiness = Readonly<{
  slug: string;
  business: BusinessPublic | null;
  isLoading: boolean;
  isError: boolean;
  /** True when the public business API returned 404 for this slug. */
  isNotFound: boolean;
}>;

export function useResolvedFollowedBusinesses(
  slugs: readonly string[],
  initialBusinessesBySlug?: Readonly<Record<string, BusinessPublic>>,
) {
  const limitedSlugs = useMemo(
    () => [...slugs].slice(0, MAX_FOLLOWS),
    [slugs],
  );

  const queries = useQueries({
    queries: limitedSlugs.map((slug) => ({
      queryKey: resolvedFollowQueryKey(slug),
      queryFn: () => fetchAPI<BusinessPublic>(`/businesses/slug/${slug}`),
      initialData: initialBusinessesBySlug?.[slug],
      enabled: limitedSlugs.length > 0,
      staleTime: 60_000,
      retry: 1,
    })),
  });

  const items: ResolvedFollowedBusiness[] = useMemo(
    () =>
      limitedSlugs.map((slug, index) => {
        const error = queries[index]?.error;
        const isNotFound =
          error instanceof ApiError && error.status === 404;
        return {
          slug,
          business: queries[index]?.data ?? null,
          isLoading: queries[index]?.isPending ?? false,
          isError: queries[index]?.isError ?? false,
          isNotFound,
        };
      }),
    [limitedSlugs, queries],
  );

  const isLoading = items.some((i) => i.isLoading);
  const staleSlugs = useMemo(
    () => items.filter((item) => item.isNotFound).map((item) => item.slug),
    [items],
  );
  const businesses = items
    .map((i) => i.business)
    .filter((b): b is BusinessPublic => b != null);

  return { items, businesses, isLoading, staleSlugs };
}
