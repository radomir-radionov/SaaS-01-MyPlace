import { HydrationBoundary } from "@tanstack/react-query";

import { ShellHomePage } from "@/domains/marketing/components/shell-home-page";
import {
  parseHomeCatalogPrefetchParams,
  prefetchHomeCatalog,
} from "@/domains/marketing/server/home-catalog-prefetch";

type SearchParams = Record<string, string | string[] | undefined>;

type HomeCatalogPrefetchedShellProps = Readonly<{
  searchParams: Promise<SearchParams>;
}>;

/** Streams catalog TanStack state after the document shell is sent. */
export async function HomeCatalogPrefetchedShell({
  searchParams,
}: HomeCatalogPrefetchedShellProps) {
  const resolvedSearchParams = await searchParams;
  const dehydratedState = await prefetchHomeCatalog(
    parseHomeCatalogPrefetchParams(resolvedSearchParams),
  );

  return (
    <HydrationBoundary state={dehydratedState}>
      <ShellHomePage />
    </HydrationBoundary>
  );
}
