"use client";

import { useState } from "react";
import { ChevronRight, X } from "lucide-react";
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
}: BusinessCatalogueItemDetailDialogProps) {
  const t = useTranslations("business");
  const [imageFailed, setImageFailed] = useState(false);
  const { data: reviewStats } = useBusinessReviews(businessId, {
    sort: "newest",
    limit: 1,
    offset: 0,
  });

  if (!entry) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="hidden" />
      </Dialog>
    );
  }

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
    onAddToRequest && isInRequest && "catalog-card-cta-saved",
  );
  const typeLabel = isService
    ? t("catalogue.detail.typeService")
    : t("catalogue.detail.typeProduct");
  const showImage = Boolean(item.image) && !imageFailed;
  const formattedPrice = formatCataloguePrice(item.price, undefined, item.currency);
  const displayAverageRating = reviewStats?.averageRating ?? item.averageRating;
  const displayReviewCount = reviewStats?.totalCount ?? item.reviewCount;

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
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setImageFailed(false);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        className={cn(
          "business-card max-h-[90vh] max-w-5xl gap-0 overflow-hidden border-brand-border p-0 sm:rounded-2xl",
          "[&>button]:hidden",
        )}
      >
        <div className="grid max-h-[90vh] grid-cols-1 overflow-y-auto md:grid-cols-2 md:overflow-hidden">
          <div className="flex min-h-0 flex-col md:overflow-y-auto">
            <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-neutral-100 md:rounded-tl-2xl">
              <DialogClose
                className="absolute right-3 top-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white opacity-90 transition-opacity hover:bg-black/70 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-white/50 focus:ring-offset-2 md:hidden"
                aria-label={t("catalogue.detail.close")}
              >
                <X className="h-4 w-4" />
              </DialogClose>
              {showImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.image!}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  onError={() => setImageFailed(true)}
                />
              ) : (
                <CatalogMediaPlaceholder
                  variant={isService ? "service" : "product"}
                />
              )}
            </div>

            <div className="flex flex-1 flex-col p-6">
              <DialogHeader className="space-y-3 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <CatalogueTagPill variant="primary">{typeLabel}</CatalogueTagPill>
                  <CatalogueTagPill variant="secondary">{categoryLabel}</CatalogueTagPill>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <DialogTitle className="min-w-0 flex-1 truncate text-2xl font-bold tracking-tight text-brand-text">
                    {item.name}
                  </DialogTitle>
                  {formattedPrice ? (
                    <span className={catalogPriceDetailClassName}>
                      {formattedPrice}
                    </span>
                  ) : null}
                </div>
                {businessName ? (
                  <Link
                    href={`/business/${slug}`}
                    className="group inline-flex max-w-full items-center gap-1 rounded-sm text-sm font-medium text-primary underline decoration-primary/50 underline-offset-4 transition-[color,text-decoration-color] hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2"
                    aria-label={t("catalogue.detail.viewBusiness", { name: businessName })}
                    onClick={() => onOpenChange(false)}
                  >
                    <span className="truncate">
                      {t("catalogue.detail.viewBusinessPage", { name: businessName })}
                    </span>
                    <ChevronRight
                      className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </Link>
                ) : null}
                <CatalogueItemRating
                  averageRating={displayAverageRating}
                  reviewCount={displayReviewCount}
                  size="md"
                  countDisplay="dot"
                  className="mt-1"
                />
              </DialogHeader>

              {item.description ? (
                <p className="mt-4 text-sm leading-relaxed text-brand-muted">
                  {item.description}
                </p>
              ) : null}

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
                        {ctaLabel}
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
                    {ctaLabel}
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

          <BusinessCatalogueReviewsPanel
            businessId={businessId}
            slug={slug}
            headerEnd={
              <DialogClose
                className="hidden h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-brand-border bg-background text-brand-muted transition-colors hover:bg-neutral-100 hover:text-brand-text focus:outline-none focus:ring-2 focus:ring-neutral-400 focus:ring-offset-2 md:flex"
                aria-label={t("catalogue.detail.close")}
              >
                <X className="h-4 w-4" />
              </DialogClose>
            }
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
