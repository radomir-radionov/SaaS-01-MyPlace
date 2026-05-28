"use client";

import { useTranslations } from "next-intl";
import { BusinessCatalogueGridSkeleton } from "@/domains/business/components/catalog-search-card-skeleton";
import { pageMainClassName } from "@/domains/business/components/business-public-page-layout";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

export type BusinessPublicPageSkeletonProps = Readonly<{
  showChrome?: boolean;
}>;

export function BusinessPublicPageSkeleton({
  showChrome = true,
}: BusinessPublicPageSkeletonProps) {
  const t = useTranslations("business");

  return (
    <div
      className={cn(showChrome && "pt-16")}
      aria-busy="true"
      aria-label={t("loadingSkeletonAria")}
    >
      <Skeleton className="h-48 w-full rounded-none sm:h-64" />

      <main className={pageMainClassName(false)}>
        <BusinessProfileCardSkeleton />
        <BusinessLocationExperienceSkeleton />
        <BusinessCatalogueSectionSkeleton />
      </main>
    </div>
  );
}

function BusinessProfileCardSkeleton() {
  return (
    <div
      className="business-card relative mb-8 overflow-hidden p-6 sm:px-10 sm:py-8"
      aria-hidden
    >
      <div className="flex flex-col items-start gap-8 md:flex-row">
        <Skeleton className="h-32 w-32 shrink-0 rounded-3xl" />
        <div className="min-w-0 flex-grow space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0 flex-1 space-y-3">
              <Skeleton className="h-9 w-48 max-w-full" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
            <div className="flex shrink-0 gap-2">
              <Skeleton className="h-10 w-24 rounded-lg" />
              <Skeleton className="h-10 w-24 rounded-lg" />
            </div>
          </div>
          <Skeleton className="h-4 w-full max-w-2xl" />
          <Skeleton className="h-4 w-4/5 max-w-xl" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
    </div>
  );
}

function BusinessLocationExperienceSkeleton() {
  return (
    <section
      className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3 md:items-stretch"
      aria-hidden
    >
      <div className="business-card flex min-h-64 flex-col gap-6 p-5 md:col-span-1">
        <Skeleton className="h-3 w-28" />
        <div className="space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-3 w-2/3" />
        </div>
        <Skeleton className="aspect-[16/10] w-full rounded-xl" />
      </div>

      <div className="business-card flex min-h-64 flex-col p-5 md:col-span-2">
        <Skeleton className="mb-4 h-3 w-24" />
        <div className="grid flex-1 grid-cols-3 gap-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="aspect-square rounded-lg" />
          ))}
        </div>
      </div>
    </section>
  );
}

function BusinessCatalogueSectionSkeleton() {
  return (
    <section className="mb-6 space-y-6" aria-hidden>
      <div className="space-y-4 border-b border-brand-border pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-56" />
          </div>
          <Skeleton className="h-10 w-52 rounded-lg" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 w-24 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
          <Skeleton className="h-9 w-20 rounded-lg" />
        </div>
      </div>
      <BusinessCatalogueGridSkeleton count={8} />
    </section>
  );
}
