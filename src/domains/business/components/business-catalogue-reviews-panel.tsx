"use client";

import { useState } from "react";
import { ArrowUpDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useBusinessReviews } from "@/domains/business/queries";
import type { ReviewItemKind, ReviewSort } from "@/domains/business/schemas";
import { BusinessReviewsList } from "@/domains/business/components/business-reviews-list";
import { BusinessReviewComposeGate } from "@/domains/business/components/business-review-compose-gate";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";

const PAGE_SIZE = 20;

export type BusinessCatalogueReviewsPanelProps = {
  businessId: number;
  slug: string;
  itemKind: ReviewItemKind;
  itemId: number;
  focusReviewId?: number | null;
  /** e.g. back control — rendered at the start of the header row */
  headerStart?: React.ReactNode;
  /** e.g. dialog close control — rendered at the end of the header row */
  headerEnd?: React.ReactNode;
  className?: string;
};

export function BusinessCatalogueReviewsPanel({
  businessId,
  slug,
  itemKind,
  itemId,
  focusReviewId,
  headerStart,
  headerEnd,
  className,
}: BusinessCatalogueReviewsPanelProps) {
  const tDetail = useTranslations("business.catalogue.detail");
  const tReviews = useTranslations("business.reviews");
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
    <aside
      className={
        className ??
        "flex min-h-[280px] flex-col border-t border-brand-border md:max-h-[90vh] md:min-h-0 md:border-l md:border-t-0"
      }
      aria-labelledby="catalogue-reviews-heading"
    >
      <header className="shrink-0 px-4 py-3">
        <div className="flex items-center gap-2">
          {headerStart}
          <h2
            id="catalogue-reviews-heading"
            className="text-sm font-bold text-brand-text"
          >
            {tDetail("reviewsTitle")}
          </h2>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  id="catalogue-review-sort"
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-7 shrink-0 border-brand-border text-brand-muted hover:text-brand-text"
                  aria-label={tReviews("sortLabel")}
                >
                  <ArrowUpDown className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[10.5rem]">
                <DropdownMenuRadioGroup
                  value={sort}
                  onValueChange={(value) => {
                    setSort(value as ReviewSort);
                    setLoadedLimit(PAGE_SIZE);
                  }}
                >
                  <DropdownMenuRadioItem value="newest">
                    {tReviews("sortNewest")}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="highest">
                    {tReviews("sortHighest")}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="lowest">
                    {tReviews("sortLowest")}
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            {headerEnd}
          </div>
        </div>
      </header>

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
        compact
        emptyTitle={tDetail("reviewsEmpty")}
        showSortControl={false}
        focusReviewId={focusReviewId}
        getReviewShareUrl={(review) => {
          if (typeof window === "undefined") return null;
          const url = new URL(window.location.href);
          url.searchParams.set("businessSlug", slug);
          url.searchParams.set("itemKind", itemKind);
          url.searchParams.set("itemId", String(itemId));
          url.searchParams.set("reviewId", String(review.id));
          url.searchParams.set("openReviews", "1");
          return url.toString();
        }}
      />

      <BusinessReviewComposeGate
        businessId={businessId}
        slug={slug}
        itemKind={itemKind}
        itemId={itemId}
        compact
        idPrefix="catalogue-review"
      />
    </aside>
  );
}
