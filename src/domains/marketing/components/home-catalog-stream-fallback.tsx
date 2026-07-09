import { CatalogResultGridSkeleton } from "@/domains/business/components/catalog-search-card-skeleton";
import { CATALOG_HOME_PAGE_SIZE } from "@/domains/business/schemas/catalog-search";
import type { CatalogSearchKind } from "@/domains/business/schemas/catalog-search";

type HomeCatalogStreamFallbackProps = Readonly<{
  kind?: CatalogSearchKind;
}>;

/** Placeholder while home catalog data streams in (matches browse grid + page size). */
export function HomeCatalogStreamFallback({
  kind = "businesses",
}: HomeCatalogStreamFallbackProps) {
  return (
    <div className="flex flex-col gap-6 px-4 pb-10 pt-4 sm:px-6">
      <CatalogResultGridSkeleton kind={kind} count={CATALOG_HOME_PAGE_SIZE} />
    </div>
  );
}
