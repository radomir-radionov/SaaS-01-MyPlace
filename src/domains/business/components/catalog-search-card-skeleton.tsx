"use client";

import { useTranslations } from "next-intl";

import type { CatalogSearchKind } from "@/domains/business/schemas/catalog-search";
import {
  BUSINESS_CATALOGUE_CARD_IMAGE_CLASS,
  BUSINESS_CATALOGUE_CARD_SIZE_CLASS,
  BUSINESS_CATALOGUE_GRID_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

const CATALOG_GRID_CLASS = {
  business:
    "scroll-mt-20 grid w-full gap-4 [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]",
  item: BUSINESS_CATALOGUE_GRID_CLASS,
} as const;

const CARD_SHELL_CLASS =
  "business-card flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)]";

const ITEM_CARD_SHELL_CLASS = cn(CARD_SHELL_CLASS, BUSINESS_CATALOGUE_CARD_SIZE_CLASS);

function catalogGridLayoutForKind(kind: CatalogSearchKind): keyof typeof CATALOG_GRID_CLASS {
  if (kind === "services" || kind === "products") return "item";
  return "business";
}

export function CatalogSearchBusinessCardSkeleton({
  className,
}: {
  className?: string;
}) {
  return (
    <div className={cn(CARD_SHELL_CLASS, className)} aria-hidden>
      <Skeleton className="aspect-[4/3] w-full shrink-0 rounded-none" />
      <div className="flex flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <Skeleton className="h-5 flex-1" />
          <Skeleton className="h-5 w-12 shrink-0" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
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
      <Skeleton
        className={cn(
          "w-full shrink-0 rounded-none",
          BUSINESS_CATALOGUE_CARD_IMAGE_CLASS,
        )}
      />
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 p-4">
        <div className="flex items-start justify-between gap-3">
          <Skeleton className="h-5 flex-1" />
          <Skeleton className="h-7 w-14 shrink-0" />
        </div>
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-6 w-24 rounded-full" />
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
  count = 8,
}: {
  kind: CatalogSearchKind;
  count?: number;
}) {
  const t = useTranslations("home");
  const layout = catalogGridLayoutForKind(kind);
  const isBusiness = layout === "business";

  return (
    <section
      className="space-y-4"
      aria-busy="true"
      aria-label={t("browseLoading")}
    >
      <ul className={CATALOG_GRID_CLASS[layout]}>
        {Array.from({ length: count }, (_, index) => (
          <li key={index}>
            {isBusiness ? (
              <CatalogSearchBusinessCardSkeleton className="h-full w-full" />
            ) : (
              <CatalogSearchItemCardSkeleton />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
