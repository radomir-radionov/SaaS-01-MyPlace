"use client";

import { useId, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import {
  catalogPriceDetailClassName,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { CataloguePrice } from "@/domains/business/components/catalogue-price";
import {
  CatalogueItemDetailGalleryProductQuickViewParts,
  CatalogueItemDetailGalleryProductThumbs,
  CatalogueItemDetailGalleryScope,
} from "@/domains/business/components/catalogue-item-detail-gallery";
import {
  BUSINESS_CATALOGUE_PRODUCT_DIALOG_DETAILS_SHELL_CLASS,
  BUSINESS_CATALOGUE_PRODUCT_DIALOG_IMAGE_COLUMN_CLASS,
  BUSINESS_CATALOGUE_PRODUCT_DIALOG_LAYOUT_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { buildCatalogItemDeepLinkHref } from "@/domains/business/lib/catalog-item-deep-link";
import { BusinessContactOptionsDialog } from "@/domains/business/components/business-contact-options-dialog";
import { ReportCatalogItemButton } from "@/domains/marketing/components/report-catalog-item-button";
import type { BusinessPublic } from "@/domains/business/schemas";
import { Button } from "@/shared/components/ui/button";
import { DialogCloseButton } from "@/shared/components/ui/dialog";
import { cn } from "@/shared/lib/utils";
import {
  DESCRIPTION_PREVIEW_LIMIT,
  trimDisplayDescription,
} from "@/domains/business/lib/trim-display-description";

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

export type BusinessCatalogueItemDetailViewProps = Readonly<{
  entry: CatalogueItem;
  slug: string;
  businessName?: string;
  business?: BusinessPublic | null;
  formatCategory: (category: string) => string;
  onSellerLinkClick?: () => void;
  className?: string;
}>;

/** Catalogue quick-view dialog content (not used on full item pages). */
export function BusinessCatalogueItemDetailView({
  entry,
  slug,
  businessName,
  business,
  formatCategory: _formatCategory,
  onSellerLinkClick,
  className,
}: BusinessCatalogueItemDetailViewProps) {
  const t = useTranslations("business");
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const entryKey = `${entry.kind}-${entry.item.id}`;
  const [prevEntryKey, setPrevEntryKey] = useState(entryKey);

  if (entryKey !== prevEntryKey) {
    setPrevEntryKey(entryKey);
    setIsDescriptionExpanded(false);
  }

  const { item } = entry;
  const description = trimDisplayDescription(item.description);
  const hasLongDescription = description.length > DESCRIPTION_PREVIEW_LIMIT;
  const descriptionText =
    isDescriptionExpanded || !hasLongDescription
      ? description
      : `${description.slice(0, DESCRIPTION_PREVIEW_LIMIT).trimEnd()}…`;

  const fullPageHref = buildCatalogItemDeepLinkHref(slug, entry);

  const dialogActionsProduct = (
    <div className="flex w-full flex-col gap-2">
      <Button
        type="button"
        className="h-10 w-full rounded-xl text-sm font-semibold sm:text-base"
        onClick={() => setContactOpen(true)}
      >
        {t("catalogue.detail.contactSeller")}
      </Button>
      <Button
        asChild
        variant="secondary"
        className="h-10 w-full rounded-xl border-0 bg-primary/10 text-sm font-semibold text-primary hover:bg-primary/15 sm:text-base"
      >
        <Link href={fullPageHref} onClick={onSellerLinkClick}>
          {t("catalogue.detail.moreDetails")}
        </Link>
      </Button>
    </div>
  );

  const dialogProductPanel = (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="flex items-start justify-between gap-2 pb-3">
          <h2 className="min-w-0 flex-1 text-pretty text-base font-semibold leading-snug text-brand-text sm:text-lg">
            {item.name}
          </h2>
          <DialogCloseButton
            aria-label={t("catalogue.detail.close")}
            className="shrink-0"
          />
        </div>
        <CatalogueItemDetailGalleryProductThumbs className="mt-0" />
        <div className="mt-4">
          <CataloguePrice
            price={item.price}
            compareAtPrice={item.compareAtPrice}
            emptyLabel={t("catalogue.priceOnRequest")}
            currency={item.currency}
            className={cn(
              catalogPriceDetailClassName,
              "text-2xl font-black leading-none tracking-tight sm:text-[1.7rem]",
            )}
          />
        </div>
        {description ? (
          <p className="mt-4 text-sm leading-relaxed text-brand-muted">
            {descriptionText}
            {hasLongDescription ? (
              <>
                {" "}
                <button
                  type="button"
                  className="inline h-auto border-0 bg-transparent p-0 text-sm font-medium text-primary"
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
      </div>
      <div className="flex shrink-0 flex-col gap-3 pt-4">
        {dialogActionsProduct}
        <ReportCatalogItemButton
          kind={entry.kind}
          itemId={entry.item.id}
          className="self-start"
        />
      </div>
    </div>
  );

  return (
    <>
    <CatalogueItemDetailGalleryScope entry={entry} itemName={item.name}>
      <div
        className={cn(
          BUSINESS_CATALOGUE_PRODUCT_DIALOG_LAYOUT_CLASS,
          "min-h-0 overflow-hidden",
          className,
        )}
      >
        <div className={BUSINESS_CATALOGUE_PRODUCT_DIALOG_IMAGE_COLUMN_CLASS}>
          <CatalogueItemDetailGalleryProductQuickViewParts
            detailPageHref={fullPageHref}
            onDetailPageClick={onSellerLinkClick}
          />
        </div>
        <div className={BUSINESS_CATALOGUE_PRODUCT_DIALOG_DETAILS_SHELL_CLASS}>
          {dialogProductPanel}
        </div>
      </div>
    </CatalogueItemDetailGalleryScope>
    <BusinessContactOptionsDialog
      open={contactOpen}
      onOpenChange={setContactOpen}
      slug={slug}
      businessName={businessName}
      business={business}
    />
    </>
  );
}
