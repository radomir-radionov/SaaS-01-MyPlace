"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { BusinessCatalogueReviewsPanel } from "@/domains/business/components/business-catalogue-reviews-panel";
import {
  BusinessCatalogueItemDetailView,
  CatalogueItemDetailActions,
  useCatalogueItemDetailCtaState,
} from "@/domains/business/components/business-catalogue-item-detail-view";
import { useBusinessReviews } from "@/domains/business/queries";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogCloseButton,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import {
  popupDialogBodyClass,
  popupDialogContentClass,
  popupDialogFooterClass,
  popupDialogImageCloseAnchorClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";

export type BusinessCatalogueItemDetailDialogProps = {
  businessId: number;
  slug: string;
  /** When set (e.g. home catalog search), links to `/business/[slug]`. */
  businessName?: string;
  entry: CatalogueItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formatCategory: (category: string) => string;
  /** Add service/product to favorites when `canAddToFavorites` (signed-in client or owner). */
  onAddToFavorites?: (entry: CatalogueItem) => void;
  /** Add service/product to active requests when `canAddToRequest`. */
  onAddToRequest?: (entry: CatalogueItem) => void;
  isFavorite?: boolean;
  isInRequest?: boolean;
  openReviewsOnOpen?: boolean;
  focusReviewId?: number | null;
};

function BusinessCatalogueItemDetailDialogBody({
  businessId,
  slug,
  businessName,
  entry,
  onOpenChange,
  formatCategory,
  onAddToFavorites,
  onAddToRequest,
  isFavorite,
  isInRequest,
  showReviews,
  setShowReviews,
  focusReviewId,
}: Readonly<{
  businessId: number;
  slug: string;
  businessName?: string;
  entry: CatalogueItem;
  onOpenChange: (open: boolean) => void;
  formatCategory: (category: string) => string;
  onAddToFavorites?: (entry: CatalogueItem) => void;
  onAddToRequest?: (entry: CatalogueItem) => void;
  isFavorite: boolean;
  isInRequest: boolean;
  showReviews: boolean;
  setShowReviews: (value: boolean) => void;
  focusReviewId: number | null;
}>) {
  const t = useTranslations("business");
  const { data: reviewStats } = useBusinessReviews(businessId, {
    sort: "newest",
    limit: 1,
    offset: 0,
    itemKind: entry.kind,
    itemId: entry.item.id,
  });
  const ctaState = useCatalogueItemDetailCtaState({
    entry,
    layout: "dialog",
    onAddToFavorites,
    onAddToRequest,
    isFavorite,
    isInRequest,
    onPrimaryActionComplete: () => onOpenChange(false),
  });

  if (showReviews) {
    return (
      <BusinessCatalogueReviewsPanel
        businessId={businessId}
        slug={slug}
        itemKind={entry.kind}
        itemId={entry.item.id}
        focusReviewId={focusReviewId}
        className="flex h-full min-h-0 flex-col"
        headerStart={
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-7 shrink-0 border-brand-border text-brand-muted hover:text-brand-text"
            aria-label={t("back")}
            title={t("back")}
            onClick={() => setShowReviews(false)}
          >
            <ArrowLeft className="size-3.5" />
          </Button>
        }
        headerEnd={
          <DialogCloseButton
            aria-label={t("catalogue.detail.close")}
            className="focus-visible:ring-offset-0"
          />
        }
      />
    );
  }

  return (
    <div
      className={cn(
        popupDialogBodyClass,
        "max-h-[min(680px,calc(100vh-1.5rem))] pt-0",
      )}
    >
      <BusinessCatalogueItemDetailView
        entry={entry}
        slug={slug}
        businessName={businessName}
        formatCategory={formatCategory}
        layout="dialog"
        onAddToFavorites={onAddToFavorites}
        onAddToRequest={onAddToRequest}
        isFavorite={isFavorite}
        isInRequest={isInRequest}
        reviewStats={
          reviewStats
            ? {
                averageRating: reviewStats.averageRating,
                totalCount: reviewStats.totalCount,
              }
            : undefined
        }
        onShowReviews={() => setShowReviews(true)}
        onSellerLinkClick={() => onOpenChange(false)}
        onPrimaryActionComplete={() => onOpenChange(false)}
        showInlineCtas={false}
      />
      <DialogFooter
        className={cn(
          popupDialogFooterClass,
          "mt-auto border-t-0 px-0 pb-4 pt-2 sm:justify-stretch sm:pt-3",
          ctaState.showDualActions && "flex flex-col gap-1.5 sm:flex-col",
        )}
      >
        <CatalogueItemDetailActions
          layout="dialog"
          showDualActions={ctaState.showDualActions}
          requestCtaVariant={ctaState.requestCtaVariant}
          requestCtaClassName={ctaState.requestCtaClassName}
          onAddToRequest={onAddToRequest}
          ctaLabelNode={ctaState.ctaLabelNode}
          onPrimaryAction={ctaState.handlePrimaryAction}
          isFavorite={isFavorite}
          onAddToFavorites={
            onAddToFavorites ? ctaState.handleAddToFavorites : undefined
          }
        />
      </DialogFooter>
    </div>
  );
}

export function BusinessCatalogueItemDetailDialog({
  businessId,
  slug,
  businessName,
  entry,
  open,
  onOpenChange,
  formatCategory,
  onAddToFavorites,
  onAddToRequest,
  isFavorite = false,
  isInRequest = false,
  openReviewsOnOpen = false,
  focusReviewId = null,
}: BusinessCatalogueItemDetailDialogProps) {
  const t = useTranslations("business");
  const [showReviews, setShowReviews] = useState(false);
  const entryKey = entry ? `${entry.kind}-${entry.item.id}` : null;
  const shouldShowReviewsOnOpen = Boolean(open && openReviewsOnOpen);
  const [prevEntryKey, setPrevEntryKey] = useState(entryKey);
  const [prevShouldShowReviewsOnOpen, setPrevShouldShowReviewsOnOpen] =
    useState(shouldShowReviewsOnOpen);

  if (entryKey !== prevEntryKey) {
    setPrevEntryKey(entryKey);
    setShowReviews(shouldShowReviewsOnOpen);
    setPrevShouldShowReviewsOnOpen(shouldShowReviewsOnOpen);
  } else if (shouldShowReviewsOnOpen !== prevShouldShowReviewsOnOpen) {
    setPrevShouldShowReviewsOnOpen(shouldShowReviewsOnOpen);
    if (shouldShowReviewsOnOpen) {
      setShowReviews(true);
    }
  }

  if (!entry) return null;

  return (
    <Dialog
      open={open && Boolean(entry)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setShowReviews(false);
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        className={cn(
          "business-card !fixed !left-1/2 !top-1/2 !z-50 !w-[min(470px,calc(100vw-1rem))] !max-w-[min(470px,calc(100vw-1rem))] !-translate-x-1/2 !-translate-y-1/2 !overflow-hidden !rounded-2xl border-brand-border sm:!w-[min(470px,calc(100vw-1.5rem))] sm:!max-w-[min(470px,calc(100vw-1.5rem))]",
          popupDialogContentClass,
          showReviews
            ? "!h-[min(680px,calc(100vh-1.5rem))]"
            : "!h-auto !max-h-[min(680px,calc(100vh-1.5rem))]",
        )}
      >
        <DialogTitle className="sr-only">
          {showReviews ? t("catalogue.detail.reviewsTitle") : entry.item.name}
        </DialogTitle>
        {!showReviews ? (
          <DialogCloseButton
            aria-label={t("catalogue.detail.close")}
            className={cn(
              popupDialogImageCloseAnchorClass,
              "focus-visible:ring-offset-0",
            )}
          />
        ) : null}
        <div
          className={cn(
            "overflow-hidden rounded-b-2xl",
            showReviews
              ? "flex min-h-0 flex-1 flex-col"
              : "max-h-[min(680px,calc(100vh-1.5rem))]",
          )}
        >
          <BusinessCatalogueItemDetailDialogBody
            businessId={businessId}
            slug={slug}
            businessName={businessName}
            entry={entry}
            onOpenChange={onOpenChange}
            formatCategory={formatCategory}
            onAddToFavorites={onAddToFavorites}
            onAddToRequest={onAddToRequest}
            isFavorite={isFavorite}
            isInRequest={isInRequest}
            showReviews={showReviews}
            setShowReviews={setShowReviews}
            focusReviewId={focusReviewId}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
