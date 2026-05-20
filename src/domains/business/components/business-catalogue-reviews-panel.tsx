"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useBusinessReviews } from "@/domains/business/queries";
import type { ReviewSort } from "@/domains/business/schemas";
import { BusinessReviewsList } from "@/domains/business/components/business-reviews-list";
import { BusinessReviewComposeGate } from "@/domains/business/components/business-review-compose-gate";

const PAGE_SIZE = 20;

export type BusinessCatalogueReviewsPanelProps = {
  businessId: number;
  slug: string;
  /** e.g. dialog close control — rendered at the end of the header row */
  headerEnd?: React.ReactNode;
};

export function BusinessCatalogueReviewsPanel({
  businessId,
  slug,
  headerEnd,
}: BusinessCatalogueReviewsPanelProps) {
  const tDetail = useTranslations("business.catalogue.detail");
  const tReviews = useTranslations("business.reviews");
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [loadedLimit, setLoadedLimit] = useState(PAGE_SIZE);

  const { data, isLoading, isFetching } = useBusinessReviews(businessId, {
    sort,
    limit: loadedLimit,
    offset: 0,
  });

  const reviews = data?.reviews ?? [];
  const totalCount = data?.totalCount ?? 0;
  const averageRating = data?.averageRating;
  const canLoadMore = reviews.length < totalCount;

  const formattedAvg =
    averageRating != null
      ? Math.abs(averageRating - Math.round(averageRating)) < 0.05
        ? String(Math.round(averageRating))
        : averageRating.toFixed(1)
      : null;

  return (
    <aside
      className="flex min-h-[280px] flex-col border-t border-brand-border md:max-h-[90vh] md:min-h-0 md:border-l md:border-t-0"
      aria-labelledby="catalogue-reviews-heading"
    >
      <header className="shrink-0 border-b border-brand-border px-4 py-3">
        <div className="flex items-center gap-2">
          <h2
            id="catalogue-reviews-heading"
            className="text-sm font-bold text-brand-text"
          >
            {tDetail("reviewsTitle")}
          </h2>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {formattedAvg != null && totalCount > 0 ? (
              <div className="flex items-center gap-1 text-xs font-semibold text-brand-muted">
                <Star
                  className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                  aria-hidden
                />
                <span>
                  <span className="text-brand-text">{formattedAvg}</span> ·{" "}
                  {totalCount} {tReviews("title").toLowerCase()}
                </span>
              </div>
            ) : null}
            {headerEnd}
          </div>
        </div>
      </header>

      <BusinessReviewsList
        reviews={reviews}
        isLoading={isLoading}
        isFetching={isFetching}
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setLoadedLimit(PAGE_SIZE);
        }}
        canLoadMore={canLoadMore}
        onLoadMore={() => setLoadedLimit((n) => n + PAGE_SIZE)}
        compact
        emptyTitle={tDetail("reviewsEmpty")}
        emptyHint={tDetail("reviewsEmptyHint")}
        sortSelectId="catalogue-review-sort"
      />

      <BusinessReviewComposeGate
        businessId={businessId}
        slug={slug}
        compact
        idPrefix="catalogue-review"
      />
    </aside>
  );
}
