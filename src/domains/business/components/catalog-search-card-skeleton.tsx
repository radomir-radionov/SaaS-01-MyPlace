"use client";

import { useTranslations } from "next-intl";

import type { CatalogSearchKind } from "@/domains/business/schemas/catalog-search";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

const CATALOG_GRID_CLASS = {
  business:
    "scroll-mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
  item: "scroll-mt-20 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4",
} as const;

const CARD_SHELL_CLASS =
  "business-card flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)]";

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
    <div className={cn(CARD_SHELL_CLASS, className)} aria-hidden>
      <Skeleton className="aspect-[4/3] w-full shrink-0 rounded-none" />
      <div className="flex flex-col gap-2 p-4">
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
          <li key={index} className="flex h-full min-h-0">
            {isBusiness ? (
              <CatalogSearchBusinessCardSkeleton />
            ) : (
              <CatalogSearchItemCardSkeleton />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
