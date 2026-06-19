"use client";

import type { CatalogSearchKind } from "@/domains/business/schemas/catalog-search";
import {
  BUSINESS_CATALOGUE_GRID_CLASS,
  CATALOG_SEARCH_BUSINESS_GRID_CLASS,
  CATALOG_SEARCH_GRID_CELL_CLASS,
  CATALOG_SEARCH_ITEM_GRID_CLASS,
  CATALOG_SEARCH_ITEM_CARD_BODY_CLASS,
  CATALOG_SEARCH_ITEM_CARD_SHELL_CLASS,
  CATALOG_SEARCH_PAGE_BODY_CLASS,
  CATALOG_SEARCH_PAGE_CARD_ASPECT_CLASS,
  CATALOG_SEARCH_PAGE_IMAGE_ASPECT,
} from "@/domains/business/components/business-catalogue-grid";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

const CARD_SHELL_CLASS =
  "business-card flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)]";

const ITEM_CARD_SHELL_CLASS = cn(CARD_SHELL_CLASS, CATALOG_SEARCH_ITEM_CARD_SHELL_CLASS);

function catalogSearchGridClassForKind(kind: CatalogSearchKind): string {
  return kind === "businesses"
    ? CATALOG_SEARCH_BUSINESS_GRID_CLASS
    : CATALOG_SEARCH_ITEM_GRID_CLASS;
}

export function CatalogSearchBusinessCardSkeleton({
  className,
}: {
  className?: string;
}) {
  return (
    <div
      className={cn(
        CARD_SHELL_CLASS,
        CATALOG_SEARCH_PAGE_CARD_ASPECT_CLASS,
        className,
      )}
      aria-hidden
    >
      <Skeleton
        className={cn(
          CATALOG_SEARCH_PAGE_IMAGE_ASPECT,
          "w-full shrink-0 rounded-none rounded-b-xl",
        )}
      />
      <div className={CATALOG_SEARCH_PAGE_BODY_CLASS}>
        <div className="flex items-start justify-between gap-2">
          <Skeleton className="h-5 flex-1" />
          <Skeleton className="h-4 w-10 shrink-0" />
        </div>
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

export function CatalogSearchItemCardSkeleton({
  className,
}: {
  className?: string;
}) {
  return (
    <div className={cn(ITEM_CARD_SHELL_CLASS, className)} aria-hidden>
      <Skeleton className="aspect-[3/4] w-full shrink-0 rounded-b-xl rounded-t-none" />
      <div className={CATALOG_SEARCH_ITEM_CARD_BODY_CLASS}>
        <Skeleton className="h-7 w-14 shrink-0" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11 shrink-0" />
        <Skeleton className="mt-auto h-6 w-full rounded-full" />
      </div>
    </div>
  );
}

/** Catalogue grid on a public business page (services / products cards). */
export function BusinessCatalogueGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={BUSINESS_CATALOGUE_GRID_CLASS} aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <CatalogSearchItemCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function CatalogResultGridSkeleton({
  kind,
  count = 10,
}: {
  kind: CatalogSearchKind;
  count?: number;
}) {
  const gridClass = catalogSearchGridClassForKind(kind);
  const isBusiness = kind === "businesses";

  return (
    <ul className={cn(gridClass, "list-none p-0")} aria-busy="true" aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className={CATALOG_SEARCH_GRID_CELL_CLASS}>
          {isBusiness ? (
            <CatalogSearchBusinessCardSkeleton />
          ) : (
            <CatalogSearchItemCardSkeleton />
          )}
        </li>
      ))}
    </ul>
  );
}
