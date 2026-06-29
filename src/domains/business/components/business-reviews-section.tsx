"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useBusinessReviews } from "@/domains/business/queries";
import type { ReviewItemKind, ReviewSort } from "@/domains/business/schemas";
import { BusinessReviewsList } from "@/domains/business/components/business-reviews-list";
import { BusinessReviewComposeGate } from "@/domains/business/components/business-review-compose-gate";
import { BusinessReviewsSortControl } from "@/domains/business/components/business-reviews-sort-control";

const PAGE_SIZE = 20;

type BusinessReviewsSectionProps = {
  businessId: number;
  slug: string;
  itemKind?: ReviewItemKind;
  itemId?: number;
};

export function BusinessReviewsSection({
  businessId,
  slug,
  itemKind,
  itemId,
}: BusinessReviewsSectionProps) {
  const t = useTranslations("business.reviews");
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [loadedLimit, setLoadedLimit] = useState(PAGE_SIZE);

  const { data, isLoading, isFetching, isError, refetch } = useBusinessReviews(businessId, {
    sort,
    limit: loadedLimit,
    offset: 0,
    itemKind,
    itemId,
  });

  const reviews = data?.reviews ?? [];
  const totalCount = data?.totalCount ?? 0;
  const canLoadMore = reviews.length < totalCount;

  return (
    <>
      <div className="business-card min-w-0 space-y-4 p-4 min-[375px]:space-y-6 min-[375px]:p-6 sm:p-8">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2 min-[375px]:gap-3">
            <h2 className="min-w-0 flex-1 text-lg font-bold text-brand-text min-[375px]:text-xl">
              {t("title")}
            </h2>
            <BusinessReviewsSortControl
              sort={sort}
              onSortChange={(next) => {
                setSort(next);
                setLoadedLimit(PAGE_SIZE);
              }}
              className="size-7 min-[375px]:size-8"
            />
          </div>
          <p className="mt-1 text-xs text-brand-muted min-[375px]:text-sm">
            {t("subtitle")}
          </p>
        </div>

        <BusinessReviewsList
          reviews={reviews}
          isLoading={isLoading}
          isFetching={isFetching}
          isError={isError}
          onRetry={() => void refetch()}
          sort={sort}
          onSortChange={(next) => {
            setSort(next);
            setLoadedLimit(PAGE_SIZE);
          }}
          canLoadMore={canLoadMore}
          onLoadMore={() => setLoadedLimit((n) => n + PAGE_SIZE)}
          businessId={businessId}
          slug={slug}
          showSortControl={false}
        />
      </div>

      <BusinessReviewComposeGate
        businessId={businessId}
        slug={slug}
        itemKind={itemKind}
        itemId={itemId}
        compact
        dock="fixed"
        idPrefix="page-review"
      />
    </>
  );
}
