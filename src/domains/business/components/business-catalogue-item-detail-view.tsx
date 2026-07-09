"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import {
  catalogPriceDetailClassName,
  formatCataloguePriceDisplay,
  getCatalogueItemCategory,
  UNCATEGORIZED,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { CatalogueItemDetailGallery } from "@/domains/business/components/catalogue-item-detail-gallery";
import { CatalogueItemRating } from "@/domains/business/components/catalogue-item-rating";
import { CatalogItemCardFavoriteAction } from "@/domains/business/components/catalog-item-card-favorite-action";
import { BUSINESS_CATALOGUE_PAGE_DETAIL_CARD_CLASS } from "@/domains/business/components/business-catalogue-grid";
import { ReportCatalogItemButton } from "@/domains/marketing/components/report-catalog-item-button";
import { Button } from "@/shared/components/ui/button";
import {
  popupDialogFooterClass,
} from "@/shared/components/ui/popup-layout";
import { cn } from "@/shared/lib/utils";
import {
  DESCRIPTION_PREVIEW_LIMIT,
  trimDisplayDescription,
} from "@/domains/business/lib/trim-display-description";
export const DETAIL_DIALOG_BTN = "!h-8 text-xs sm:!h-9 sm:text-sm";

export function CatalogueTagPill({
  children,
  variant = "primary",
}: {
  children: ReactNode;
  variant?: "primary" | "secondary";
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit rounded-full border px-2.5 py-1 font-mono text-xs font-black uppercase tracking-wider sm:px-3 sm:tracking-widest",
        variant === "primary"
          ? "border-brand-border bg-muted text-brand-muted"
          : "catalog-category-pill px-2.5 py-1 font-mono text-xs font-black uppercase tracking-wider sm:px-3 sm:tracking-widest",
      )}
    >
      {children}
    </span>
  );
}

export function GradientChevronRight({ className }: { className?: string }) {
  const gradientId = useId().replace(/:/g, "");

  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={className}>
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

export type CatalogueItemDetailCtaState = Readonly<{
  showDualActions: boolean;
  requestCtaVariant: "gradient" | "default";
  requestCtaClassName: string;
  ctaLabelNode: ReactNode;
  handlePrimaryAction: () => void;
  handleAddToFavorites: () => void;
}>;

export function useCatalogueItemDetailCtaState({
  entry,
  onAddToFavorites,
  onAddToRequest,
  isFavorite = false,
  isInRequest = false,
  onPrimaryActionComplete,
}: Readonly<{
  entry: CatalogueItem;
  layout: "dialog" | "page";
  onAddToFavorites?: (entry: CatalogueItem) => void;
  onAddToRequest?: (entry: CatalogueItem) => void;
  isFavorite?: boolean;
  isInRequest?: boolean;
  onPrimaryActionComplete?: () => void;
}>): CatalogueItemDetailCtaState {
  const t = useTranslations("business");
  const isService = entry.kind === "service";

  const ctaLabel = onAddToRequest
    ? isInRequest
      ? t("catalogue.inRequest")
      : t("catalogue.addToRequest")
    : onAddToFavorites
      ? isFavorite
        ? t("catalogue.inFavorites")
        : t("catalogue.addToFavorites")
      : isService
        ? t("catalogue.addToRequest")
        : t("catalogue.purchase");

  const showDualActions = Boolean(onAddToRequest && onAddToFavorites);
  const requestCtaVariant = onAddToRequest ? "gradient" : "default";
  const requestCtaClassName = cn(
    "catalog-card-cta !rounded-full",
    DETAIL_DIALOG_BTN,
    onAddToRequest && !isInRequest && "catalog-card-cta-request-inactive",
    onAddToRequest && isInRequest && "catalog-card-cta-saved",
  );
  const isRequestCtaInactive = Boolean(onAddToRequest && !isInRequest);
  const ctaLabelNode = isRequestCtaInactive ? (
    <span className="catalog-card-cta-request-inactive-label">{ctaLabel}</span>
  ) : (
    ctaLabel
  );

  const handlePrimaryAction = () => {
    if (onAddToRequest) {
      onAddToRequest(entry);
      onPrimaryActionComplete?.();
      return;
    }
    if (onAddToFavorites) {
      onAddToFavorites(entry);
      onPrimaryActionComplete?.();
      return;
    }
    console.log("[catalogue] buy", {
      kind: entry.kind,
      id: entry.item.id,
      businessId: entry.item.businessId,
      name: entry.item.name,
      price: entry.item.price,
    });
  };

  const handleAddToFavorites = () => {
    if (!onAddToFavorites) return;
    onAddToFavorites(entry);
  };

  return {
    showDualActions,
    requestCtaVariant,
    requestCtaClassName,
    ctaLabelNode,
    handlePrimaryAction,
    handleAddToFavorites,
  };
}

export type BusinessCatalogueItemDetailViewProps = Readonly<{
  entry: CatalogueItem;
  slug: string;
  businessName?: string;
  formatCategory: (category: string) => string;
  layout: "dialog" | "page";
  onAddToFavorites?: (entry: CatalogueItem) => void;
  onAddToRequest?: (entry: CatalogueItem) => void;
  isFavorite?: boolean;
  isInRequest?: boolean;
  reviewStats?: { averageRating: number | null; totalCount: number };
  onShowReviews?: () => void;
  reviewsPageHref?: string;
  onSellerLinkClick?: () => void;
  onPrimaryActionComplete?: () => void;
  /** When false, CTAs render only via `renderCtaBar` (page mobile sticky bar). */
  showInlineCtas?: boolean;
  className?: string;
}>;

export function BusinessCatalogueItemDetailView({
  entry,
  slug,
  businessName,
  formatCategory,
  layout,
  onAddToFavorites,
  onAddToRequest,
  isFavorite = false,
  isInRequest = false,
  reviewStats,
  onShowReviews,
  reviewsPageHref,
  onSellerLinkClick,
  onPrimaryActionComplete,
  showInlineCtas = true,
  className,
}: BusinessCatalogueItemDetailViewProps) {
  const t = useTranslations("business");
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const isPage = layout === "page";
  const entryKey = `${entry.kind}-${entry.item.id}`;
  const [prevEntryKey, setPrevEntryKey] = useState(entryKey);

  if (entryKey !== prevEntryKey) {
    setPrevEntryKey(entryKey);
    setIsDescriptionExpanded(false);
  }

  const ctaState = useCatalogueItemDetailCtaState({
    entry,
    layout,
    onAddToFavorites,
    onAddToRequest,
    isFavorite,
    isInRequest,
    onPrimaryActionComplete,
  });
  const {
    showDualActions,
    requestCtaVariant,
    requestCtaClassName,
    ctaLabelNode,
    handlePrimaryAction,
    handleAddToFavorites,
  } = ctaState;

  const { item } = entry;
  const isService = entry.kind === "service";
  const category = getCatalogueItemCategory(entry);
  const categoryLabel =
    category === UNCATEGORIZED ? t("otherCategory") : formatCategory(category);
  const typeLabel = isService
    ? t("catalogue.detail.typeService")
    : t("catalogue.detail.typeProduct");
  const description = trimDisplayDescription(item.description);
  const formattedPrice = formatCataloguePriceDisplay(
    item.price,
    t("catalogue.priceOnRequest"),
    undefined,
    item.currency,
  );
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
      : `${description.slice(0, DESCRIPTION_PREVIEW_LIMIT).trimEnd()}…`;

  const actions = (
    <CatalogueItemDetailActions
      layout={isPage ? "dialog" : layout}
      showDualActions={showDualActions}
      requestCtaVariant={requestCtaVariant}
      requestCtaClassName={requestCtaClassName}
      onAddToRequest={onAddToRequest}
      ctaLabelNode={ctaLabelNode}
      onPrimaryAction={handlePrimaryAction}
      isFavorite={isFavorite}
      onAddToFavorites={onAddToFavorites ? handleAddToFavorites : undefined}
    />
  );

  const handleShowReviews = () => {
    onShowReviews?.();
  };

  const reviewsTrailingAction = reviewsPageHref ? (
    <Link
      href={reviewsPageHref}
      className="group inline-flex h-auto items-center px-0 text-sm font-medium text-primary/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2"
    >
      <span className="catalog-gradient-text-hover">
        {t("catalogue.detail.seeAllReviews")}
      </span>
    </Link>
  ) : (
    <Button
      type="button"
      variant="ghost"
      className="group inline h-auto px-0 text-sm font-medium text-primary/75 hover:bg-transparent focus-visible:ring-0"
      onClick={handleShowReviews}
    >
      <span className="catalog-gradient-text-hover">
        {t("catalogue.detail.seeAll")}
      </span>
    </Button>
  );

  const detailGallery = (
    <CatalogueItemDetailGallery
      entry={entry}
      itemName={item.name}
      className={!isPage ? "w-full pt-4" : undefined}
    />
  );

  const detailMetadata = (
    <div className="flex min-w-0 flex-col space-y-2 sm:space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <CatalogueTagPill variant="primary">{typeLabel}</CatalogueTagPill>
          <CatalogueTagPill variant="secondary">{categoryLabel}</CatalogueTagPill>
        </div>
        <span
          className={cn(
            catalogPriceDetailClassName,
            "text-xl font-black leading-none min-[375px]:text-2xl sm:text-3xl",
          )}
        >
          {formattedPrice}
        </span>
      </div>
      {isPage ? (
        <h1 className="min-w-0 text-balance text-lg font-bold tracking-tight text-brand-text min-[375px]:text-xl sm:text-2xl">
          {item.name}
        </h1>
      ) : (
        <h2 className="min-w-0 text-balance text-lg font-bold tracking-tight text-brand-text min-[375px]:text-xl sm:text-2xl">
          {item.name}
        </h2>
      )}
      {businessName ? (
        <Link
          href={`/business/${slug}`}
          className="group inline-flex max-w-full items-center gap-1 rounded-sm text-sm font-medium text-primary/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2"
          aria-label={t("catalogue.detail.viewBusiness", { name: businessName })}
          onClick={onSellerLinkClick}
        >
          <span className="catalog-gradient-text-hover">
            {t("catalogue.detail.viewBusinessPage", { name: businessName })}
          </span>
          <span className="relative size-4 shrink-0">
            <ChevronRight
              className="absolute inset-0 size-4 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:opacity-0 group-focus-visible:translate-x-0.5 group-focus-visible:opacity-0"
              aria-hidden
            />
            <GradientChevronRight className="absolute inset-0 size-4 opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:translate-x-0.5 group-focus-visible:opacity-100" />
          </span>
        </Link>
      ) : null}
      <CatalogueItemRating
        averageRating={displayAverageRating}
        reviewCount={displayReviewCount}
        size="md"
        countDisplay="dot"
        className="mt-1"
        trailingAction={reviewsTrailingAction}
      />
      {description ? (
        <p className="text-sm leading-normal text-brand-muted">
          {descriptionText}
          {hasLongDescription ? (
            <>
              {" "}
              <button
                type="button"
                className="inline h-auto border-0 bg-transparent p-0 text-sm font-medium text-primary transition-colors hover:text-primary/80"
                onClick={() => setIsDescriptionExpanded((current) => !current)}
              >
                {isDescriptionExpanded
                  ? t("catalogue.detail.showLess")
                  : t("catalogue.detail.showMore")}
              </button>
            </>
          ) : null}
        </p>
      ) : null}
      <ReportCatalogItemButton
        kind={entry.kind}
        itemId={entry.item.id}
        className="self-start"
      />
    </div>
  );

  const detailContent = (
    <div
      className={cn(
        "flex min-h-0 flex-col",
        isPage ? "gap-4 pb-4" : "gap-3",
      )}
    >
      {detailGallery}
      {detailMetadata}
    </div>
  );

  const detailFooter = showInlineCtas ? (
    <div
      className={cn(
        popupDialogFooterClass,
        "mt-auto border-t-0 px-0 pb-4 pt-2 sm:justify-stretch sm:pt-3",
        showDualActions && "flex flex-col gap-1.5 sm:flex-col",
      )}
    >
      {actions}
    </div>
  ) : null;

  if (isPage) {
    return (
      <article
        className={cn(BUSINESS_CATALOGUE_PAGE_DETAIL_CARD_CLASS, className)}
      >
        <div className="px-4 pt-4">
          {detailContent}
          {detailFooter}
        </div>
      </article>
    );
  }

  return (
    <div
      className={cn(
        "flex min-h-0 flex-col gap-4",
        showInlineCtas || isPage ? "pb-4" : null,
        className,
      )}
    >
      {detailContent}
      {showInlineCtas ? actions : null}
    </div>
  );
}

export function CatalogueItemDetailActions({
  layout,
  showDualActions,
  requestCtaVariant,
  requestCtaClassName,
  onAddToRequest,
  ctaLabelNode,
  onPrimaryAction,
  isFavorite = false,
  onAddToFavorites,
  className,
}: Readonly<{
  layout: "dialog" | "page";
  showDualActions: boolean;
  requestCtaVariant: "gradient" | "default";
  requestCtaClassName: string;
  onAddToRequest?: (entry: CatalogueItem) => void;
  ctaLabelNode: ReactNode;
  onPrimaryAction: () => void;
  isFavorite?: boolean;
  onAddToFavorites?: () => void;
  className?: string;
}>) {
  const isPage = layout === "page";

  return (
    <div
      className={cn(
        "flex flex-col gap-1.5",
        isPage ? "inline-flex max-w-full items-stretch" : "w-full",
        className,
      )}
    >
      {showDualActions ? (
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Button
            type="button"
            variant={requestCtaVariant}
            size="sm"
            className={cn(isPage ? "min-w-[7.5rem]" : "flex-1", requestCtaClassName)}
            onClick={onPrimaryAction}
          >
            {ctaLabelNode}
          </Button>
          {onAddToFavorites ? (
            <CatalogItemCardFavoriteAction
              isFavorite={isFavorite}
              onToggle={onAddToFavorites}
              placement="inline"
              className="h-8 w-8 sm:h-9 sm:w-9 [&_svg]:h-3.5 [&_svg]:w-3.5"
            />
          ) : null}
        </div>
      ) : (
        <Button
          type="button"
          variant={onAddToRequest ? requestCtaVariant : "default"}
          size="sm"
          className={
            onAddToRequest
              ? cn(isPage ? "min-w-[7.5rem]" : "w-full", requestCtaClassName)
              : cn(
                  "business-btn-primary font-bold uppercase tracking-widest",
                  isPage ? "min-w-[7.5rem]" : "w-full",
                  DETAIL_DIALOG_BTN,
                )
          }
          onClick={onPrimaryAction}
        >
          {ctaLabelNode}
        </Button>
      )}
    </div>
  );
}

/** Mobile sticky CTA bar for full-page item detail. */
export function BusinessCatalogueItemDetailMobileCtaBar({
  entry,
  onAddToFavorites,
  onAddToRequest,
  isFavorite = false,
  isInRequest = false,
}: Readonly<{
  entry: CatalogueItem;
  onAddToFavorites?: (entry: CatalogueItem) => void;
  onAddToRequest?: (entry: CatalogueItem) => void;
  isFavorite?: boolean;
  isInRequest?: boolean;
}>) {
  const t = useTranslations("business");
  const isService = entry.kind === "service";
  const ctaLabel = onAddToRequest
    ? isInRequest
      ? t("catalogue.inRequest")
      : t("catalogue.addToRequest")
    : onAddToFavorites
      ? isFavorite
        ? t("catalogue.inFavorites")
        : t("catalogue.addToFavorites")
      : isService
        ? t("catalogue.addToRequest")
        : t("catalogue.purchase");
  const showDualActions = Boolean(onAddToRequest && onAddToFavorites);
  const requestCtaClassName = cn(
    "catalog-card-cta !h-10 flex-1 !rounded-full text-sm",
    onAddToRequest && !isInRequest && "catalog-card-cta-request-inactive",
    onAddToRequest && isInRequest && "catalog-card-cta-saved",
  );
  const isRequestCtaInactive = Boolean(onAddToRequest && !isInRequest);
  const ctaLabelNode = isRequestCtaInactive ? (
    <span className="catalog-card-cta-request-inactive-label">{ctaLabel}</span>
  ) : (
    ctaLabel
  );

  const handlePrimaryAction = () => {
    if (onAddToRequest) {
      onAddToRequest(entry);
      return;
    }
    if (onAddToFavorites) {
      onAddToFavorites(entry);
    }
  };

  const handleAddToFavorites = () => {
    if (!onAddToFavorites) return;
    onAddToFavorites(entry);
  };

  if (!onAddToRequest && !onAddToFavorites) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 overflow-x-clip border-t border-brand-border bg-white/95 p-3 backdrop-blur-md supports-[backdrop-filter]:bg-white/85 lg:hidden">
      <div className="mx-auto flex min-w-0 max-w-app items-center gap-2 px-1">
        {showDualActions ? (
          <>
            <Button
              type="button"
              variant="gradient"
              className={requestCtaClassName}
              onClick={handlePrimaryAction}
            >
              {ctaLabelNode}
            </Button>
            <CatalogItemCardFavoriteAction
              isFavorite={isFavorite}
              onToggle={handleAddToFavorites}
              placement="inline"
              className="h-10 w-10 shrink-0 [&_svg]:h-4 [&_svg]:w-4"
            />
          </>
        ) : (
          <Button
            type="button"
            variant={onAddToRequest ? "gradient" : "default"}
            className={
              onAddToRequest
                ? requestCtaClassName
                : "business-btn-primary !h-10 w-full !rounded-full text-sm font-bold uppercase tracking-widest"
            }
            onClick={handlePrimaryAction}
          >
            {ctaLabelNode}
          </Button>
        )}
      </div>
    </div>
  );
}
