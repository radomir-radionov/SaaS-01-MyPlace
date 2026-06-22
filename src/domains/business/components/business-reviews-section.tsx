"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useBusinessReviews } from "@/domains/business/queries";
import type { ReviewSort } from "@/domains/business/schemas";
import { BusinessReviewsList } from "@/domains/business/components/business-reviews-list";
import { BusinessReviewComposeGate } from "@/domains/business/components/business-review-compose-gate";

const PAGE_SIZE = 20;

type BusinessReviewsSectionProps = {
  businessId: number;
  slug: string;
};

export function BusinessReviewsSection({
  businessId,
  slug,
}: BusinessReviewsSectionProps) {
  const t = useTranslations("business.reviews");
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [loadedLimit, setLoadedLimit] = useState(PAGE_SIZE);

  const { data, isLoading, isFetching, isError, refetch } = useBusinessReviews(businessId, {
    sort,
    limit: loadedLimit,
    offset: 0,
  });

  const reviews = data?.reviews ?? [];
  const totalCount = data?.totalCount ?? 0;
  const canLoadMore = reviews.length < totalCount;

  return (
    <div className="business-card space-y-6 p-6 sm:p-8">
      <div>
        <h2 className="text-xl font-bold text-brand-text">{t("title")}</h2>
        <p className="mt-1 text-sm text-brand-muted">{t("subtitle")}</p>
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
      />

      <div className="border-t border-brand-border pt-4">
        <BusinessReviewComposeGate
          businessId={businessId}
          slug={slug}
          title={t("writeTitle")}
        />
      </div>
    </div>
  );
}
