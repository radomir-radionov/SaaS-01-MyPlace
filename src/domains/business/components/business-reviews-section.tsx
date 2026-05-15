"use client";

import { useCallback, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import { Input } from "@/shared/components/ui/input";
import { useBusinessReviews } from "@/domains/business/queries";
import { useSubmitBusinessReview } from "@/domains/business/mutations";
import type { ReviewSort } from "@/domains/business/schemas";
import { RatingDisplay } from "@/shared/components/ui/rating-display";
import { StarRating } from "./star-rating";

const PAGE_SIZE = 20;

export function BusinessRatingSummary({
  businessId,
  slug,
}: {
  businessId: number;
  slug: string;
}) {
  const t = useTranslations("business.reviews");
  const { data } = useBusinessReviews(businessId, {
    sort: "newest",
    limit: 1,
    offset: 0,
  });
  if (!data || data.totalCount === 0) return null;
  const avg = data.averageRating;
  if (avg == null) return null;
  return (
    <div className="mt-2 flex w-full justify-center">
      <RatingDisplay
        rating={avg}
        reviewsCount={data.totalCount}
        discussionUrl={`/business/${slug}/reviews`}
        discussionLabel={t("discussionCta")}
        className="justify-center text-slate-700"
      />
    </div>
  );
}

type BusinessReviewsSectionProps = {
  businessId: number;
  slug: string;
};

export function BusinessReviewsSection({
  businessId,
  slug,
}: BusinessReviewsSectionProps) {
  const t = useTranslations("business.reviews");
  const locale = useLocale();
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [loadedLimit, setLoadedLimit] = useState(PAGE_SIZE);

  const { data, isLoading, isFetching } = useBusinessReviews(businessId, {
    sort,
    limit: loadedLimit,
    offset: 0,
  });

  const submitMutation = useSubmitBusinessReview(businessId, slug);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [authorName, setAuthorName] = useState("");

  const formatDate = useCallback(
    (d: Date | string) => {
      const date = typeof d === "string" ? new Date(d) : d;
      return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
        date,
      );
    },
    [locale],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = comment.trim();
    if (!trimmed) {
      toast.error(t("validationComment"));
      return;
    }
    submitMutation.mutate(
      {
        rating,
        comment: trimmed,
        authorName: authorName.trim() || null,
      },
      {
        onSuccess: () => {
          setComment("");
          setAuthorName("");
          setRating(5);
          toast.success(t("toastSubmitted"));
        },
        onError: (err: unknown) => {
          const msg =
            err instanceof Error ? err.message.toLowerCase() : String(err);
          if (msg.includes("already submitted") || msg.includes("recently")) {
            toast.error(t("toastDuplicate"));
          } else {
            toast.error(t("toastError"));
          }
        },
      },
    );
  };

  const reviews = data?.reviews ?? [];
  const totalCount = data?.totalCount ?? 0;
  const canLoadMore = reviews.length < totalCount;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">{t("title")}</h2>
        <p className="text-sm text-slate-500 mt-1">{t("subtitle")}</p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 sr-only">
          {t("sortLabel")}
        </label>
        <select
          id="review-sort"
          name="sort"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as ReviewSort);
            setLoadedLimit(PAGE_SIZE);
          }}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 max-w-xs"
        >
          <option value="newest">{t("sortNewest")}</option>
          <option value="highest">{t("sortHighest")}</option>
        </select>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-slate-600">{t("empty")}</p>
      ) : (
        <ul className="space-y-4">
          {reviews.map((r) => (
            <li
              key={r.id}
              className="border-b border-slate-100 pb-4 last:border-0 last:pb-0"
            >
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <StarRating value={r.rating} readOnly size="sm" />
                <span className="text-sm font-medium text-slate-900">
                  {r.authorName?.trim() || t("anonymous")}
                </span>
                <span className="text-xs text-slate-400">
                  {formatDate(r.createdAt)}
                </span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                {r.comment}
              </p>
            </li>
          ))}
        </ul>
      )}

      {canLoadMore && !isLoading && (
        <Button
          type="button"
          variant="outline"
          className="w-full sm:w-auto rounded-full border-slate-200"
          disabled={isFetching}
          onClick={() => setLoadedLimit((n) => n + PAGE_SIZE)}
        >
          {isFetching ? t("loading") : t("loadMore")}
        </Button>
      )}

      <div className="pt-4 border-t border-slate-100">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">
          {t("writeTitle")}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label className="text-slate-700">{t("ratingLabel")}</Label>
            <div className="mt-2">
              <StarRating value={rating} onChange={setRating} size="md" />
            </div>
          </div>
          <div>
            <Label htmlFor="review-author" className="text-slate-700">
              {t("yourName")}
            </Label>
            <Input
              id="review-author"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              maxLength={120}
              placeholder={t("anonymousHint")}
              className="mt-1.5 border-slate-200 bg-slate-50"
            />
          </div>
          <div>
            <Label htmlFor="review-comment" className="text-slate-700">
              {t("comment")}
            </Label>
            <Textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t("commentPlaceholder")}
              maxLength={2000}
              rows={4}
              required
              className="mt-1.5 border-slate-200 bg-slate-50"
            />
          </div>
          <Button
            type="submit"
            className="rounded-full"
            disabled={submitMutation.isPending}
          >
            {submitMutation.isPending ? t("submitting") : t("submit")}
          </Button>
        </form>
      </div>
    </div>
  );
}
