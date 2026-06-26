import { CatalogResultGridSkeleton } from "@/domains/business/components/catalog-search-card-skeleton";

/** Placeholder while home catalog data streams in (matches default browse grid). */
export function HomeCatalogStreamFallback() {
  return (
    <div className="flex flex-col gap-6 px-4 pb-10 pt-4 sm:px-6">
      <CatalogResultGridSkeleton kind="businesses" count={10} />
    </div>
  );
}
