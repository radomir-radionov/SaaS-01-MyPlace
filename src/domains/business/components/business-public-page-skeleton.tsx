"use client";

import { useTranslations } from "next-intl";
import { BusinessCatalogueGridSkeleton } from "@/domains/business/components/catalog-search-card-skeleton";
import {
  BUSINESS_PORTFOLIO_PREVIEW_GRID_CLASS,
  BUSINESS_PORTFOLIO_PREVIEW_IMAGE_ASPECT_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { PROFILE_AVATAR_SIZE_PX } from "@/domains/business/components/business-profile-hero";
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
      className="business-card relative mb-8 overflow-hidden p-5 md:p-6 xl:px-10 xl:py-8"
      aria-hidden
    >
      {/* ≤678px */}
      <div className="hidden flex-col gap-4 max-[678px]:flex xl:hidden">
        <Skeleton
          className="mx-auto shrink-0 rounded-2xl md:rounded-3xl"
          style={{
            width: PROFILE_AVATAR_SIZE_PX,
            height: PROFILE_AVATAR_SIZE_PX,
            minWidth: PROFILE_AVATAR_SIZE_PX,
            minHeight: PROFILE_AVATAR_SIZE_PX,
          }}
        />
        <div className="min-w-0 space-y-3">
          <Skeleton className="h-9 w-48 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
          <Skeleton className="h-4 w-40 max-w-full" />
          <Skeleton className="h-4 w-full max-w-2xl" />
          <Skeleton className="h-4 w-4/5 max-w-xl" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="flex justify-center gap-2 pt-1">
          <Skeleton className="h-10 w-10 rounded-lg" />
          <Skeleton className="h-10 w-24 rounded-lg" />
          <Skeleton className="h-10 w-10 rounded-lg" />
        </div>
      </div>

      {/* 679px–1280px */}
      <div className="hidden flex-col gap-4 min-[679px]:flex xl:hidden">
        <div className="flex items-start gap-4">
          <Skeleton
            className="shrink-0 rounded-2xl md:rounded-3xl"
            style={{
              width: PROFILE_AVATAR_SIZE_PX,
              height: PROFILE_AVATAR_SIZE_PX,
              minWidth: PROFILE_AVATAR_SIZE_PX,
              minHeight: PROFILE_AVATAR_SIZE_PX,
            }}
          />
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton className="h-9 w-48 max-w-full" />
            <Skeleton className="h-4 w-72 max-w-full" />
            <Skeleton className="h-4 w-40 max-w-full" />
            <Skeleton className="h-4 w-full max-w-2xl" />
            <Skeleton className="h-4 w-4/5 max-w-xl" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
        <div className="flex justify-center gap-2 pt-1">
          <Skeleton className="h-10 w-10 rounded-lg" />
          <Skeleton className="h-10 w-24 rounded-lg" />
          <Skeleton className="h-10 w-10 rounded-lg" />
        </div>
      </div>

      {/* xl+ */}
      <div className="hidden items-start gap-8 xl:flex">
        <Skeleton
          className="shrink-0 rounded-2xl md:rounded-3xl"
          style={{
            width: PROFILE_AVATAR_SIZE_PX,
            height: PROFILE_AVATAR_SIZE_PX,
            minWidth: PROFILE_AVATAR_SIZE_PX,
            minHeight: PROFILE_AVATAR_SIZE_PX,
          }}
        />
        <div className="min-w-0 w-full flex-grow space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-3">
              <Skeleton className="h-9 w-48 max-w-full" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
            <div className="flex shrink-0 gap-2">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <Skeleton className="h-10 w-24 rounded-lg" />
              <Skeleton className="h-10 w-10 rounded-lg" />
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
      className="mb-8 grid grid-cols-1 gap-6 min-[1220px]:grid-cols-3 min-[1220px]:items-stretch"
      aria-hidden
    >
      <div className="business-card flex min-h-64 flex-col gap-6 p-5 min-[1220px]:col-span-1">
        <div className="flex flex-col gap-4 md:max-[1219px]:flex-row md:max-[1219px]:items-start">
          <div className="min-w-0 flex-[1.35] space-y-3">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="aspect-[16/10] w-full rounded-xl max-[767px]:aspect-[16/8]" />
          </div>
          <div className="flex flex-col gap-4 border-t border-brand-border pt-4 md:max-[1219px]:flex-1 md:max-[1219px]:border-l md:max-[1219px]:border-t-0 md:max-[1219px]:pl-4 md:max-[1219px]:pt-0">
            <div className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-full" />
            </div>
            <div className="space-y-2 border-t border-brand-border pt-4">
              <Skeleton className="h-3 w-16" />
              <div className="flex gap-2">
                <Skeleton className="size-8 rounded-lg" />
                <Skeleton className="size-8 rounded-lg" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="business-card flex min-h-64 flex-col p-5 min-[1220px]:col-span-2">
        <Skeleton className="mb-3 h-3 w-24 min-[1220px]:mb-4" />
        <div className={BUSINESS_PORTFOLIO_PREVIEW_GRID_CLASS}>
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton
              key={index}
              className={cn(
                BUSINESS_PORTFOLIO_PREVIEW_IMAGE_ASPECT_CLASS,
                "rounded-lg",
              )}
            />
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
