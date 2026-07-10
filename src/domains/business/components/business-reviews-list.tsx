"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Pencil, Share2, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Textarea } from "@/shared/components/ui/textarea";
import type { ReviewPublic, ReviewSort } from "@/domains/business/schemas";
import { REVIEW_OWNER_REPLY_MAX_LENGTH } from "@/domains/business/schemas";
import { BusinessReviewEditDialog } from "@/domains/business/components/business-review-edit-dialog";
import { BusinessReviewsSortControl } from "@/domains/business/components/business-reviews-sort-control";
import { ReviewAttachmentThumbnail } from "@/domains/business/components/review-attachment-image";
import { StarRating } from "@/domains/business/components/star-rating";
import { DataLoadError } from "@/shared/components/data-load-error";
import { useCurrentUser } from "@/domains/auth/queries/use-current-user";
import {
  useDeleteBusinessReview,
  useReplyToBusinessReview,
} from "@/domains/business/mutations";
import { useMyBusinesses } from "@/domains/business/queries";
import {
  getReviewEditRemainingMs,
  isReviewDeletableByAuthor,
  isReviewEditableByAuthor,
} from "@/domains/business/lib/review-edit-window";
import { cn } from "@/shared/lib/utils";

export type BusinessReviewsListProps = {
  reviews: ReviewPublic[];
  isLoading: boolean;
  isFetching: boolean;
  isError?: boolean;
  onRetry?: () => void;
  sort: ReviewSort;
  onSortChange: (sort: ReviewSort) => void;
  canLoadMore: boolean;
  onLoadMore: () => void;
  businessId?: number;
  slug?: string;
  compact?: boolean;
  emptyTitle?: string;
  emptyHint?: string;
  sortSelectId?: string;
  showSortControl?: boolean;
  focusReviewId?: number | null;
  getReviewShareUrl?: (review: ReviewPublic) => string | null;
};

export function BusinessReviewsList({
  reviews,
  isLoading,
  isFetching,
  isError = false,
  onRetry,
  sort,
  onSortChange,
  canLoadMore,
  onLoadMore,
  businessId,
  slug,
  compact = false,
  emptyTitle,
  emptyHint,
  sortSelectId = "review-sort",
  showSortControl = true,
  focusReviewId,
  getReviewShareUrl,
}: BusinessReviewsListProps) {
  const REVIEW_PREVIEW_LENGTH = 220;
  const t = useTranslations("business.reviews");
  const tCatalogue = useTranslations("business.catalogue");
  const tRetry = useTranslations("errorPage");
  const locale = useLocale();
  const { data: user } = useCurrentUser();
  const { data: myBusinesses } = useMyBusinesses(
    Boolean(user?.id && businessId),
  );
  const viewerOwnsBusiness = useMemo(
    () =>
      Boolean(
        businessId &&
          myBusinesses?.businesses.some((row) => row.businessId === businessId),
      ),
    [businessId, myBusinesses?.businesses],
  );
  const deleteMutation = useDeleteBusinessReview(businessId, slug ?? "");
  const replyMutation = useReplyToBusinessReview(businessId, slug ?? "");
  const [editingReview, setEditingReview] = useState<ReviewPublic | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [expandedReviewIds, setExpandedReviewIds] = useState<Set<number>>(
    () => new Set(),
  );
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const hasEditableWindow = Boolean(
    user?.id &&
      businessId &&
      slug &&
      reviews.some(
        (review) =>
          review.authorUserId === user.id &&
          getReviewEditRemainingMs(review, nowMs) > 0,
      ),
  );

  useEffect(() => {
    const needsTimer = hasEditableWindow || editingReview != null;
    if (!needsTimer) return;
    const intervalId = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (
        editingReview &&
        user?.id &&
        !isReviewEditableByAuthor(editingReview, user.id, now)
      ) {
        setEditingReview(null);
        toast.error(t("toastEditExpired"));
      }
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [hasEditableWindow, editingReview, user?.id, t]);
  const getDisplayName = useCallback(
    (authorName?: string | null) => authorName?.trim() || t("anonymous"),
    [t],
  );

  const formatDate = useCallback(
    (d: Date | string) => {
      const date = typeof d === "string" ? new Date(d) : d;
      return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
        date,
      );
    },
    [locale],
  );

  const getAvatarLetter = useCallback((name: string) => {
    const firstChar = name.trim().charAt(0);
    return firstChar ? firstChar.toUpperCase() : "?";
  }, []);

  const copyReviewLink = useCallback(
    async (review: ReviewPublic) => {
      if (typeof window === "undefined") return;

      const shareUrl = getReviewShareUrl?.(review);
      const reviewUrl = shareUrl
        ? new URL(shareUrl)
        : new URL(window.location.href);
      reviewUrl.hash = `review-${review.id}`;

      try {
        await navigator.clipboard.writeText(reviewUrl.toString());
        toast.success(t("copyLinkSuccess"));
      } catch {
        toast.error(t("copyLinkError"));
      }
    },
    [getReviewShareUrl, t],
  );
  const toggleExpandedReview = useCallback((reviewId: number) => {
    setExpandedReviewIds((prev) => {
      const next = new Set(prev);
      if (next.has(reviewId)) {
        next.delete(reviewId);
      } else {
        next.add(reviewId);
      }
      return next;
    });
  }, []);
  const toPreviewComment = useCallback((comment: string) => {
    if (comment.length <= REVIEW_PREVIEW_LENGTH) return comment;
    const sliced = comment.slice(0, REVIEW_PREVIEW_LENGTH).trimEnd();
    const lastSpaceIdx = sliced.lastIndexOf(" ");
    const safeSlice =
      lastSpaceIdx > REVIEW_PREVIEW_LENGTH * 0.6
        ? sliced.slice(0, lastSpaceIdx)
        : sliced;
    return `${safeSlice}...`;
  }, []);

  const handleDeleteReview = useCallback(
    (reviewId: number) => {
      deleteMutation.mutate(reviewId, {
        onSuccess: () => {
          if (editingReview?.id === reviewId) setEditingReview(null);
          toast.success(t("toastDeleted"));
        },
        onError: () => toast.error(t("toastDeleteError")),
      });
    },
    [deleteMutation, editingReview?.id, t],
  );

  const handleSubmitOwnerReply = useCallback(
    (review: ReviewPublic) => {
      const draft = replyDrafts[review.id] ?? review.ownerReply ?? "";
      const trimmed = draft.trim();
      if (!trimmed) {
        toast.error(t("validationOwnerReply"));
        return;
      }
      if (trimmed.length > REVIEW_OWNER_REPLY_MAX_LENGTH) {
        toast.error(
          t("validationOwnerReplyMax", { max: REVIEW_OWNER_REPLY_MAX_LENGTH }),
        );
        return;
      }
      replyMutation.mutate(
        { reviewId: review.id, reply: trimmed },
        {
          onSuccess: () => {
            toast.success(t("toastReplyPosted"));
            setReplyDrafts((prev) => {
              const next = { ...prev };
              delete next[review.id];
              return next;
            });
          },
          onError: () => toast.error(t("toastReplyError")),
        },
      );
    },
    [replyDrafts, replyMutation, t],
  );

  useEffect(() => {
    if (!focusReviewId) return;
    const node = document.getElementById(`review-${focusReviewId}`);
    if (!node) return;
    node.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focusReviewId, reviews]);

  return (
    <div
      className={cn("flex min-h-0 flex-col", compact ? "flex-1 gap-2" : "")}
    >
      {businessId && slug && editingReview ? (
        <BusinessReviewEditDialog
          key={editingReview.id}
          businessId={businessId}
          slug={slug}
          review={editingReview}
          open
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setEditingReview(null);
          }}
        />
      ) : null}
      {showSortControl ? (
        <div className={cn("flex justify-end", compact ? "px-4 pt-3" : "mb-1")}>
          <BusinessReviewsSortControl
            sort={sort}
            onSortChange={onSortChange}
            id={sortSelectId}
            compact={compact}
          />
        </div>
      ) : null}

      <div
        className={cn(
          compact
            ? cn(
                "min-h-0 overflow-y-auto",
                "flex-1",
                showSortControl ? "px-4" : "px-4 pt-1",
              )
            : "",
        )}
      >
        {isLoading ? (
          <ReviewsListSkeleton compact={compact} />
        ) : isError ? (
          <DataLoadError
            title={tCatalogue("reviewsLoadError")}
            retryLabel={tRetry("tryAgain")}
            onRetry={onRetry}
            className="mx-auto max-w-sm"
          />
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
          <ul
            className={cn(
              "space-y-4 min-[375px]:space-y-5",
              compact && "space-y-4",
            )}
          >
            {reviews.map((r) => {
              const displayName = getDisplayName(r.authorName);
              const avatarLetter = getAvatarLetter(displayName);
              const canExpand = r.comment.length > REVIEW_PREVIEW_LENGTH;
              const isExpanded = expandedReviewIds.has(r.id);
              const previewComment = toPreviewComment(r.comment);
              const renderedComment =
                canExpand && !isExpanded ? previewComment : r.comment;
              const imageUrls = r.imageUrls ?? [];
              const canEdit =
                businessId != null &&
                slug != null &&
                isReviewEditableByAuthor(r, user?.id, nowMs);
              const canDelete =
                businessId != null &&
                slug != null &&
                isReviewDeletableByAuthor(r, user?.id);
              const ownerReplyText = r.ownerReply?.trim() || null;
              const replyDraft = replyDrafts[r.id] ?? ownerReplyText ?? "";

              return (
                <li
                  key={r.id}
                  id={`review-${r.id}`}
                  className={cn(
                    "group relative rounded-2xl border border-brand-border/70 bg-background",
                    compact
                      ? "px-3 py-2.5"
                      : "px-3 py-2.5 min-[375px]:px-4 min-[375px]:py-3",
                  )}
                >
                  {canEdit || canDelete ? (
                    <div className="absolute top-3 right-3 flex shrink-0 items-center gap-1">
                      {canEdit ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={cn(
                            "rounded-2xl bg-muted/50 text-muted-foreground/85 hover:bg-muted/70 hover:text-brand-text",
                            compact ? "size-6" : "size-7",
                          )}
                          aria-label={t("editReview")}
                          title={t("editReview")}
                          onClick={() => setEditingReview(r)}
                        >
                          <Pencil className={compact ? "size-2.5" : "size-3"} />
                        </Button>
                      ) : null}
                      {canDelete ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={cn(
                            "rounded-2xl bg-muted/50 text-muted-foreground/85 hover:bg-destructive/10 hover:text-destructive",
                            compact ? "size-6" : "size-7",
                          )}
                          aria-label={t("deleteReview")}
                          title={t("deleteReview")}
                          disabled={deleteMutation.isPending}
                          onClick={() => handleDeleteReview(r.id)}
                        >
                          <Trash2 className={compact ? "size-2.5" : "size-3"} />
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className={cn(
                      "absolute bottom-3 right-3 shrink-0 rounded-2xl bg-muted/50 text-muted-foreground/70 opacity-0 pointer-events-none transition-opacity group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto hover:bg-muted/70 hover:text-muted-foreground/85 focus-visible:opacity-100 focus-visible:pointer-events-auto",
                      compact ? "size-6" : "size-7",
                    )}
                    aria-label={t("copyLinkLabel")}
                    title={t("copyLinkLabel")}
                    onClick={() => void copyReviewLink(r)}
                  >
                    <Share2 className={compact ? "size-2.5" : "size-3"} />
                  </Button>
                  <div className="flex items-start gap-2.5 min-[375px]:gap-3">
                    <div
                      className={cn(
                        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted text-foreground",
                        compact
                          ? "size-7 text-xs font-semibold"
                          : "size-7 text-xs font-semibold min-[375px]:size-8",
                      )}
                      aria-hidden="true"
                    >
                      {avatarLetter}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col gap-1.5 min-[375px]:flex-row min-[375px]:items-start min-[375px]:justify-between min-[375px]:gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span
                            className={cn(
                              "font-medium text-brand-text",
                              compact
                                ? "text-xs"
                                : "text-xs min-[375px]:text-sm",
                            )}
                          >
                            {displayName}
                          </span>
                          <span className="text-[11px] text-brand-muted min-[375px]:text-xs">
                            {formatDate(r.createdAt)}
                          </span>
                        </div>
                        <div className="shrink-0 self-start pr-8 min-[375px]:pr-0">
                          <StarRating
                            value={r.rating}
                            readOnly
                            showValue
                            size="sm"
                          />
                        </div>
                      </div>
                      <p
                        className={cn(
                          "mt-1.5 whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed text-brand-text/80",
                          compact
                            ? "min-h-10 pr-10 text-sm"
                            : "min-h-10 pr-2 text-sm min-[375px]:min-h-12 min-[375px]:pr-11 min-[375px]:text-base",
                        )}
                      >
                        {renderedComment}
                        {canExpand && !isExpanded ? " " : null}
                        {canExpand && !isExpanded ? (
                          <button
                            type="button"
                            className="inline font-medium text-brand-accent hover:underline"
                            onClick={() => toggleExpandedReview(r.id)}
                          >
                            {t("showMore")}
                          </button>
                        ) : null}
                      </p>
                      {canExpand && isExpanded ? (
                        <button
                          type="button"
                          className="mt-1 text-xs font-medium text-brand-accent hover:underline"
                          onClick={() => toggleExpandedReview(r.id)}
                        >
                          {t("showLess")}
                        </button>
                      ) : null}
                      {imageUrls.length > 0 ? (
                        <div
                          className={cn(
                            "mt-2 grid grid-cols-4 gap-1.5 min-[375px]:gap-2",
                            compact && "gap-1.5",
                          )}
                        >
                          {imageUrls.slice(0, 4).map((url, index) => (
                            <a
                              key={`${r.id}-${url}-${index}`}
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="relative block aspect-square overflow-hidden rounded-md border border-brand-border bg-muted"
                              aria-label={t("viewImage", { index: index + 1 })}
                            >
                              <ReviewAttachmentThumbnail
                                src={url}
                                alt={t("attachedImageAlt", {
                                  index: index + 1,
                                })}
                              />
                            </a>
                          ))}
                        </div>
                      ) : null}
                      {ownerReplyText && !viewerOwnsBusiness ? (
                        <div className="mt-3 rounded-xl border border-brand-border/60 bg-muted/40 px-3 py-2">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
                            {t("ownerReplyLabel")}
                            {r.ownerRepliedAt
                              ? ` · ${formatDate(r.ownerRepliedAt)}`
                              : null}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-brand-text/85 [overflow-wrap:anywhere]">
                            {ownerReplyText}
                          </p>
                        </div>
                      ) : null}
                      {viewerOwnsBusiness && businessId && slug ? (
                        <div className="mt-3 space-y-2 rounded-xl border border-brand-border/60 bg-muted/30 px-3 py-2.5">
                          {ownerReplyText ? (
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
                              {t("ownerReplyLabel")}
                              {r.ownerRepliedAt
                                ? ` · ${formatDate(r.ownerRepliedAt)}`
                                : null}
                            </p>
                          ) : (
                            <p className="text-xs font-medium text-brand-text">
                              {t("ownerReplyLabel")}
                            </p>
                          )}
                          <Textarea
                            value={replyDraft}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [r.id]: e.target.value,
                              }))
                            }
                            placeholder={t("ownerReplyPlaceholder")}
                            maxLength={REVIEW_OWNER_REPLY_MAX_LENGTH}
                            rows={compact ? 2 : 3}
                            className="border-brand-border bg-background text-sm"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] text-brand-muted">
                              {t("ownerReplyLength", {
                                current: replyDraft.length,
                                max: REVIEW_OWNER_REPLY_MAX_LENGTH,
                              })}
                            </p>
                            <Button
                              type="button"
                              size="sm"
                              className="h-8 rounded-full px-3 text-xs"
                              disabled={replyMutation.isPending}
                              onClick={() => handleSubmitOwnerReply(r)}
                            >
                              {replyMutation.isPending
                                ? t("ownerReplySubmitting")
                                : ownerReplyText
                                  ? t("ownerReplyUpdate")
                                  : t("ownerReplySubmit")}
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {canLoadMore && !isLoading ? (
        <div className={cn(compact ? "px-4 pb-2" : "pt-1 min-[375px]:pt-2")}>
          <Button
            type="button"
            variant="outline"
            className={cn(
              "w-full rounded-lg border-brand-border",
              compact
                ? "h-8 text-xs"
                : "h-9 w-full text-sm min-[375px]:h-10 sm:w-auto",
            )}
            disabled={isFetching}
            onClick={onLoadMore}
          >
            {isFetching ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                <span className="sr-only">{t("loading")}</span>
              </>
            ) : (
              t("loadMore")
            )}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function ReviewsListSkeleton({ compact }: Readonly<{ compact: boolean }>) {
  return (
    <div className={cn("space-y-3", compact ? "pb-2" : "pb-4")} aria-hidden>
      {Array.from({ length: compact ? 3 : 4 }, (_, index) => (
        <div
          key={index}
          className={cn(
            "rounded-2xl border border-brand-border/70 bg-background",
            compact ? "px-3 py-2.5" : "px-4 py-3",
          )}
        >
          <div className="flex items-start gap-3">
            <Skeleton
              className={cn("rounded-full", compact ? "size-7" : "size-8")}
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className={cn(compact ? "h-3 w-24" : "h-4 w-32")} />
                <Skeleton className={cn(compact ? "h-3 w-14" : "h-4 w-16")} />
              </div>
              <Skeleton className={cn(compact ? "h-3 w-full" : "h-4 w-full")} />
              <Skeleton className={cn(compact ? "h-3 w-4/5" : "h-4 w-2/3")} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
