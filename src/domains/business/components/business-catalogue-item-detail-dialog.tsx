"use client";

import { useId, useState } from "react";
import { ArrowLeft, ChevronRight, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import {
  catalogPriceDetailClassName,
  formatCataloguePrice,
  getCatalogueItemCategory,
  UNCATEGORIZED,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { CatalogueItemRating } from "@/domains/business/components/catalogue-item-rating";
import { BusinessCatalogueReviewsPanel } from "@/domains/business/components/business-catalogue-reviews-panel";
import { CatalogItemCardFavoriteAction } from "@/domains/business/components/catalog-item-card-favorite-action";
import { useBusinessReviews } from "@/domains/business/queries";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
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
  onEdit?: () => void;
  editLabel?: string;
  /** Add service/product to favorites when `canAddToFavorites` (signed-in client or owner). */
  onAddToFavorites?: (entry: CatalogueItem) => void;
  /** Add service/product to active requests when `canAddToRequest`. */
  onAddToRequest?: (entry: CatalogueItem) => void;
  isFavorite?: boolean;
  isInRequest?: boolean;
  openReviewsOnOpen?: boolean;
  focusReviewId?: number | null;
};

function CatalogueTagPill({
  children,
  variant = "primary",
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary";
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit rounded-full border px-3 py-1 font-mono text-[10px] font-black uppercase tracking-widest",
        variant === "primary"
          ? "border-brand-border bg-neutral-50 text-brand-muted"
          : "catalog-category-pill px-3 py-1 font-mono text-[10px] font-black uppercase tracking-widest",
      )}
    >
      {children}
    </span>
  );
}

function GradientChevronRight({ className }: { className?: string }) {
  const gradientId = useId().replace(/:/g, "");

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className={className}
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="hsl(var(--logo-from))" />
          <stop offset="100%" stopColor="hsl(var(--logo-to))" />
        </linearGradient>
      </defs>
      <path
        d="m9 18 6-6-6-6"
        stroke={`url(#${gradientId})`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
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
  onEdit,
  editLabel,
  onAddToFavorites,
  onAddToRequest,
  isFavorite = false,
  isInRequest = false,
  openReviewsOnOpen = false,
  focusReviewId = null,
}: BusinessCatalogueItemDetailDialogProps) {
  const DESCRIPTION_PREVIEW_LIMIT = 170;
  const t = useTranslations("business");
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showReviews, setShowReviews] = useState(false);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const reviewItemKind = entry?.kind;
  const reviewItemId = entry?.item.id;
  const { data: reviewStats } = useBusinessReviews(businessId, {
    sort: "newest",
    limit: 1,
    offset: 0,
    itemKind: reviewItemKind,
    itemId: reviewItemId,
  });
  const entryKey = entry ? `${entry.kind}-${entry.item.id}` : null;
  const shouldShowReviewsOnOpen = Boolean(open && openReviewsOnOpen);
  const [prevEntryKey, setPrevEntryKey] = useState(entryKey);
  const [prevShouldShowReviewsOnOpen, setPrevShouldShowReviewsOnOpen] =
    useState(shouldShowReviewsOnOpen);

  if (entryKey !== prevEntryKey) {
    setPrevEntryKey(entryKey);
    setShowReviews(shouldShowReviewsOnOpen);
    setIsDescriptionExpanded(false);
    setPrevShouldShowReviewsOnOpen(shouldShowReviewsOnOpen);
  } else if (shouldShowReviewsOnOpen !== prevShouldShowReviewsOnOpen) {
    setPrevShouldShowReviewsOnOpen(shouldShowReviewsOnOpen);
    if (shouldShowReviewsOnOpen) {
      setShowReviews(true);
    }
  }

  if (!entry) return null;

  const { item } = entry;
  const isService = entry.kind === "service";
  const category = getCatalogueItemCategory(entry);
  const categoryLabel =
    category === UNCATEGORIZED ? t("otherCategory") : formatCategory(category);
  const ctaLabel = onAddToRequest
    ? isInRequest
      ? t("catalogue.inRequest")
      : t("catalogue.addToRequest")
    : onAddToFavorites
      ? isFavorite
        ? t("catalogue.inFavorites")
        : t("catalogue.addToFavorites")
      : isService
        ? t("catalogue.book")
        : t("catalogue.purchase");
  const favoritesLabel = isFavorite
    ? t("catalogue.inFavorites")
    : t("catalogue.addToFavorites");
  const showDualActions = Boolean(onAddToRequest && onAddToFavorites);
  const requestCtaVariant = onAddToRequest ? "gradient" : "default";
  const requestCtaClassName = cn(
    "catalog-card-cta h-11 !rounded-full text-sm",
    onAddToRequest && !isInRequest && "catalog-card-cta-request-inactive",
    onAddToRequest && isInRequest && "catalog-card-cta-saved",
  );
  const isRequestCtaInactive = Boolean(onAddToRequest && !isInRequest);
  const ctaLabelNode = isRequestCtaInactive ? (
    <span className="catalog-card-cta-request-inactive-label">{ctaLabel}</span>
  ) : (
    ctaLabel
  );
  const typeLabel = isService
    ? t("catalogue.detail.typeService")
    : t("catalogue.detail.typeProduct");
  const itemImages = Array.isArray(item.images) ? item.images : [];
  const allImages = (
    itemImages.length > 0 ? itemImages : item.image ? [item.image] : []
  )
    .map((value) => value.trim())
    .filter(Boolean);
  const activeImage = allImages[activeImageIndex] ?? allImages[0] ?? null;
  const activeImageFailed = activeImage
    ? failedImages.includes(activeImage)
    : false;
  const showImage = Boolean(activeImage) && !activeImageFailed;
  const description = item.description?.trim() ?? "";
  const formattedPrice = formatCataloguePrice(item.price, undefined, item.currency);
  const hasItemRating = item.averageRating != null && item.reviewCount > 0;
  const statsAverageRating = reviewStats?.averageRating ?? null;
  const statsReviewCount = reviewStats?.totalCount ?? 0;
  const hasStatsRating = statsAverageRating != null && statsReviewCount > 0;
  const displayAverageRating = hasItemRating
    ? item.averageRating
    : hasStatsRating
      ? statsAverageRating
      : item.averageRating;
  const displayReviewCount = hasItemRating
    ? item.reviewCount
    : hasStatsRating
      ? statsReviewCount
      : item.reviewCount;
  const hasLongDescription = description.length > DESCRIPTION_PREVIEW_LIMIT;
  const descriptionText =
    isDescriptionExpanded || !hasLongDescription
      ? description
      : `${description.slice(0, DESCRIPTION_PREVIEW_LIMIT).trimEnd()}...`;

  const handlePrimaryAction = () => {
    if (onAddToRequest) {
      onAddToRequest(entry);
      onOpenChange(false);
      return;
    }
    if (onAddToFavorites) {
      onAddToFavorites(entry);
      onOpenChange(false);
      return;
    }
    console.log("[catalogue] buy", {
      kind: entry.kind,
      id: item.id,
      businessId: item.businessId,
      name: item.name,
      price: item.price,
    });
  };

  const handleAddToFavorites = () => {
    if (!onAddToFavorites) return;
    onAddToFavorites(entry);
  };

  const handleEdit = () => {
    onEdit?.();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open && Boolean(entry)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setFailedImages([]);
          setActiveImageIndex(0);
          setShowReviews(false);
          setIsDescriptionExpanded(false);
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        className={cn(
          "business-card !fixed !left-1/2 !top-1/2 !z-50 !h-[min(540px,calc(100vh-1.5rem))] !w-[min(626px,calc(100vw-1.5rem))] !max-w-[min(626px,calc(100vw-1.5rem))] !-translate-x-1/2 !-translate-y-1/2 gap-0 overflow-visible border-brand-border p-0 sm:rounded-2xl",
          "[&>button:not([aria-label])]:hidden",
        )}
      >
        <DialogTitle className="sr-only">
          {showReviews ? t("catalogue.detail.reviewsTitle") : item.name}
        </DialogTitle>
        <DialogClose
          className="absolute -top-5 right-2 z-30 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-brand-border bg-background/95 text-brand-muted shadow-sm backdrop-blur transition-colors hover:bg-neutral-100 hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2"
          aria-label={t("catalogue.detail.close")}
        >
          <X className="h-4 w-4" />
        </DialogClose>
        <div className="h-full overflow-hidden sm:rounded-2xl">
          {showReviews ? (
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
            />
          ) : (
            <div className="grid h-full grid-cols-1 overflow-y-auto md:overflow-hidden">
              <div className="flex h-full min-h-0 flex-col md:overflow-y-auto">
                <div className="flex h-full flex-col p-6">
                  <div className="grid gap-4 sm:grid-cols-[minmax(0,250px)_minmax(0,1fr)]">
                    <div className="overflow-hidden rounded-xl border border-brand-border bg-neutral-100">
                      <div className="aspect-[3/4] w-full">
                        {showImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={activeImage!}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                            onError={() => {
                              if (!activeImage) return;
                              setFailedImages((current) =>
                                current.includes(activeImage)
                                  ? current
                                  : [...current, activeImage],
                              );
                            }}
                          />
                        ) : (
                          <CatalogMediaPlaceholder
                            variant={isService ? "service" : "product"}
                          />
                        )}
                      </div>
                    </div>

                    <DialogHeader className="space-y-3 text-left">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <CatalogueTagPill variant="primary">{typeLabel}</CatalogueTagPill>
                          <CatalogueTagPill variant="secondary">{categoryLabel}</CatalogueTagPill>
                        </div>
                        {formattedPrice ? (
                          <span
                            className={cn(
                              catalogPriceDetailClassName,
                              "text-3xl font-black leading-none",
                            )}
                          >
                            {formattedPrice}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <h2 className="min-w-0 flex-1 truncate text-xl font-bold tracking-tight text-brand-text sm:text-2xl">
                          {item.name}
                        </h2>
                      </div>
                      {businessName ? (
                        <Link
                          href={`/business/${slug}`}
                        className="group inline-flex max-w-full items-center gap-1 rounded-sm text-sm font-medium text-primary/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2"
                          aria-label={t("catalogue.detail.viewBusiness", { name: businessName })}
                          onClick={() => onOpenChange(false)}
                        >
                          <span className="catalog-gradient-text-hover">
                            {t("catalogue.detail.viewBusinessPage", { name: businessName })}
                          </span>
                        <span className="relative size-4 shrink-0">
                          <ChevronRight
                            className="absolute inset-0 size-4 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:opacity-0 group-focus-visible:translate-x-0.5 group-focus-visible:opacity-0"
                            aria-hidden
                          />
                          <GradientChevronRight
                            className="absolute inset-0 size-4 opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:translate-x-0.5 group-focus-visible:opacity-100"
                          />
                        </span>
                        </Link>
                      ) : null}
                      <CatalogueItemRating
                        averageRating={displayAverageRating}
                        reviewCount={displayReviewCount}
                        size="md"
                        countDisplay="dot"
                        className="mt-1"
                        trailingAction={
                          <Button
                            type="button"
                            variant="ghost"
                          className="group inline h-auto px-0 text-sm font-medium text-primary/75 hover:bg-transparent focus-visible:ring-0"
                            onClick={() => setShowReviews(true)}
                          >
                            <span className="catalog-gradient-text-hover">
                              {t("catalogue.detail.seeAll")}
                            </span>
                          </Button>
                        }
                      />
                      {allImages.length > 1 ? (
                        <div className="flex w-full flex-wrap items-center justify-center gap-2 pt-1">
                          {allImages.map((imageUrl, index) => (
                            <button
                              key={imageUrl}
                              type="button"
                              className={cn(
                                "relative h-14 w-10 shrink-0 origin-center overflow-hidden rounded-md border transition-[transform,border-color,box-shadow] duration-200",
                                activeImage === imageUrl
                                  ? "z-10 scale-110 border-brand-text shadow-sm"
                                  : "border-brand-border hover:border-brand-muted",
                              )}
                              onClick={() => setActiveImageIndex(index)}
                              aria-label={`Open image ${index + 1}`}
                            >
                              {failedImages.includes(imageUrl) ? (
                                <CatalogMediaPlaceholder
                                  variant={isService ? "service" : "product"}
                                  className="h-full w-full bg-neutral-100"
                                  iconClassName="size-4 opacity-60"
                                />
                              ) : (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={imageUrl}
                                  alt=""
                                  className="h-full w-full object-cover"
                                  referrerPolicy="no-referrer"
                                  onError={() => {
                                    setFailedImages((current) =>
                                      current.includes(imageUrl)
                                        ? current
                                        : [...current, imageUrl],
                                    );
                                  }}
                                />
                              )}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </DialogHeader>
                  </div>

                  <div className="mt-4 pr-1">
                    {description ? (
                      <p
                        className="text-sm leading-relaxed text-brand-muted"
                      >
                        {descriptionText}{" "}
                        {hasLongDescription ? (
                          <Button
                            type="button"
                            variant="ghost"
                            className="inline h-auto px-0 text-sm font-medium text-primary hover:bg-transparent hover:text-primary/80"
                            onClick={() =>
                              setIsDescriptionExpanded((current) => !current)
                            }
                          >
                            {isDescriptionExpanded
                              ? t("catalogue.detail.showLess")
                              : t("catalogue.detail.showMore")}
                          </Button>
                        ) : null}
                      </p>
                    ) : (
                      <span className="block h-[1.5rem]" aria-hidden />
                    )}
                  </div>

                  <DialogFooter
                    className={cn(
                      "mt-auto border-t border-brand-border pt-4 sm:justify-stretch",
                      (onEdit || showDualActions) && "flex flex-col gap-2 sm:flex-col",
                    )}
                  >
                    {showDualActions ? (
                      <>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant={requestCtaVariant}
                            className={cn("flex-1", requestCtaClassName)}
                            onClick={handlePrimaryAction}
                          >
                            {ctaLabelNode}
                          </Button>
                          <CatalogItemCardFavoriteAction
                            isFavorite={isFavorite}
                            onToggle={handleAddToFavorites}
                            placement="inline"
                          />
                        </div>
                      </>
                    ) : (
                      <Button
                        type="button"
                        variant={onAddToRequest ? requestCtaVariant : "default"}
                        className={
                          onAddToRequest
                            ? requestCtaClassName
                            : "business-btn-primary h-11 w-full text-sm font-bold uppercase tracking-widest"
                        }
                        onClick={handlePrimaryAction}
                      >
                        {ctaLabelNode}
                      </Button>
                    )}
                    {onEdit && editLabel ? (
                        <Button
                          type="button"
                          variant="outline"
                          className="h-11 w-full text-sm font-bold uppercase tracking-widest"
                          onClick={handleEdit}
                        >
                          {editLabel}
                        </Button>
                    ) : null}
                  </DialogFooter>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
