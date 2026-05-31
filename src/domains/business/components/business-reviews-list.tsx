"use client";

import { useCallback } from "react";
import { ArrowUpDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import type { ReviewPublic, ReviewSort } from "@/domains/business/schemas";
import { StarRating } from "@/domains/business/components/star-rating";
import { cn } from "@/shared/lib/utils";

export type BusinessReviewsListProps = {
  reviews: ReviewPublic[];
  isLoading: boolean;
  isFetching: boolean;
  sort: ReviewSort;
  onSortChange: (sort: ReviewSort) => void;
  canLoadMore: boolean;
  onLoadMore: () => void;
  compact?: boolean;
  emptyTitle?: string;
  emptyHint?: string;
  sortSelectId?: string;
  showSortControl?: boolean;
};

export function BusinessReviewsList({
  reviews,
  isLoading,
  isFetching,
  sort,
  onSortChange,
  canLoadMore,
  onLoadMore,
  compact = false,
  emptyTitle,
  emptyHint,
  sortSelectId = "review-sort",
  showSortControl = true,
}: BusinessReviewsListProps) {
  const t = useTranslations("business.reviews");
  const locale = useLocale();

  const formatDate = useCallback(
    (d: Date | string) => {
      const date = typeof d === "string" ? new Date(d) : d;
      return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
        date,
      );
    },
    [locale],
  );

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", compact && "gap-3")}>
      {showSortControl ? (
        <div className={cn("flex justify-end", compact ? "px-4 pt-3" : "mb-1")}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                id={sortSelectId}
                type="button"
                variant="outline"
                size="icon"
                className={cn(
                  "shrink-0 border-brand-border text-brand-muted hover:text-brand-text",
                  compact ? "size-7" : "size-8",
                )}
                aria-label={t("sortLabel")}
              >
                <ArrowUpDown className={compact ? "size-3.5" : "size-4"} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[10.5rem]">
              <DropdownMenuRadioGroup
                value={sort}
                onValueChange={(value) => onSortChange(value as ReviewSort)}
              >
                <DropdownMenuRadioItem value="newest">
                  {t("sortNewest")}
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="highest">
                  {t("sortHighest")}
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="lowest">
                  {t("sortLowest")}
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : null}

      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto",
          compact ? (showSortControl ? "px-4" : "px-4 pt-3") : "",
        )}
      >
        {isLoading ? (
          <p className="text-sm text-brand-muted">{t("loading")}</p>
        ) : reviews.length === 0 ? (
          <div className={cn("py-8 text-center", compact && "py-12")}>
            <p className="text-sm font-semibold text-brand-text">
              {emptyTitle ?? t("empty")}
            </p>
            {emptyHint ? (
              <p className="mt-1 text-xs text-brand-muted">{emptyHint}</p>
            ) : null}
          </div>
        ) : (
          <ul className={cn("space-y-4", compact && "space-y-3")}>
            {reviews.map((r) => (
              <li
                key={r.id}
                className="border-b border-brand-border pb-4 last:border-0 last:pb-0"
              >
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <StarRating value={r.rating} readOnly size="sm" />
                  <span
                    className={cn(
                      "font-medium text-brand-text",
                      compact ? "text-xs" : "text-sm",
                    )}
                  >
                    {r.authorName?.trim() || t("anonymous")}
                  </span>
                  <span className="text-xs text-brand-muted">
                    {formatDate(r.createdAt)}
                  </span>
                </div>
                <p
                  className={cn(
                    "whitespace-pre-wrap leading-relaxed text-brand-text/80",
                    compact ? "text-xs" : "text-sm",
                  )}
                >
                  {r.comment}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {canLoadMore && !isLoading ? (
        <div className={cn(compact ? "px-4 pb-2" : "pt-2")}>
          <Button
            type="button"
            variant="outline"
            className={cn(
              "rounded-lg border-brand-border",
              compact ? "h-8 w-full text-xs" : "w-full sm:w-auto",
            )}
            disabled={isFetching}
            onClick={onLoadMore}
          >
            {isFetching ? t("loading") : t("loadMore")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
