"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import {
  catalogPriceDetailClassName,
  getCatalogueItemCategory,
  UNCATEGORIZED,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { CataloguePrice } from "@/domains/business/components/catalogue-price";
import {
  CatalogueTagPill,
  GradientChevronRight,
} from "@/domains/business/components/business-catalogue-item-detail-view";
import { CatalogueItemDetailGallery } from "@/domains/business/components/catalogue-item-detail-gallery";
import {
  BUSINESS_CATALOGUE_ITEM_PAGE_DETAILS_CARD_CLASS,
  BUSINESS_CATALOGUE_ITEM_PAGE_GALLERY_COLUMN_CLASS,
  BUSINESS_CATALOGUE_ITEM_PAGE_LAYOUT_CLASS,
  BUSINESS_CATALOGUE_ITEM_PAGE_SHELL_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { ReportCatalogItemButton } from "@/domains/marketing/components/report-catalog-item-button";
import { BusinessContactOptionsDialog } from "@/domains/business/components/business-contact-options-dialog";
import { Button } from "@/shared/components/ui/button";
import type { BusinessPublic } from "@/domains/business/schemas";
import {
  DESCRIPTION_PREVIEW_LIMIT,
  trimDisplayDescription,
} from "@/domains/business/lib/trim-display-description";
import { cn } from "@/shared/lib/utils";

export type BusinessCatalogItemPageDetailProps = Readonly<{
  entry: CatalogueItem;
  slug: string;
  business: BusinessPublic;
  businessName: string;
  formatCategory: (category: string) => string;
}>;

export function BusinessCatalogItemPageDetail({
  entry,
  slug,
  business,
  businessName,
  formatCategory,
}: BusinessCatalogItemPageDetailProps) {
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
  const isService = entry.kind === "service";
  const category = getCatalogueItemCategory(entry);
  const categoryLabel =
    category === UNCATEGORIZED ? t("otherCategory") : formatCategory(category);
  const typeLabel = isService
    ? t("catalogue.detail.typeService")
    : t("catalogue.detail.typeProduct");
  const description = trimDisplayDescription(item.description);
  const hasLongDescription = description.length > DESCRIPTION_PREVIEW_LIMIT;
  const descriptionText =
    isDescriptionExpanded || !hasLongDescription
      ? description
      : `${description.slice(0, DESCRIPTION_PREVIEW_LIMIT).trimEnd()}…`;

  const businessHref = `/business/${slug}`;

  return (
    <>
    <article className={BUSINESS_CATALOGUE_ITEM_PAGE_SHELL_CLASS}>
      <div className={BUSINESS_CATALOGUE_ITEM_PAGE_LAYOUT_CLASS}>
        <div className={BUSINESS_CATALOGUE_ITEM_PAGE_GALLERY_COLUMN_CLASS}>
          <CatalogueItemDetailGallery
            entry={entry}
            itemName={item.name}
            presentation="page"
          />
        </div>

        <div className={BUSINESS_CATALOGUE_ITEM_PAGE_DETAILS_CARD_CLASS}>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <CatalogueTagPill variant="primary">{typeLabel}</CatalogueTagPill>
            <CatalogueTagPill variant="secondary">{categoryLabel}</CatalogueTagPill>
          </div>

          <div className="space-y-2">
            <h1 className="text-balance text-2xl font-bold tracking-tight text-brand-text min-[375px]:text-3xl sm:text-[2rem] sm:leading-tight">
              {item.name}
            </h1>
            <Link
              href={businessHref}
              className="group inline-flex max-w-full items-center gap-1 rounded-sm text-sm font-medium text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2"
              aria-label={t("catalogue.detail.viewBusiness", { name: businessName })}
            >
              <span className="catalog-gradient-text-hover truncate">
                {businessName}
              </span>
              <span className="relative size-4 shrink-0">
                <ChevronRight
                  className="absolute inset-0 size-4 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:opacity-0"
                  aria-hidden
                />
                <GradientChevronRight
                  className="absolute inset-0 size-4 opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
                />
              </span>
            </Link>
          </div>

          <CataloguePrice
            price={item.price}
            compareAtPrice={item.compareAtPrice}
            emptyLabel={t("catalogue.priceOnRequest")}
            currency={item.currency}
            className={cn(
              catalogPriceDetailClassName,
              "text-3xl font-black leading-none tracking-tight sm:text-4xl",
            )}
          />

          {description ? (
            <div className="space-y-2">
              <h2 className="business-section-label">
                {t("catalogue.detail.descriptionLabel")}
              </h2>
              <p className="text-sm leading-relaxed text-brand-muted sm:text-base">
                {descriptionText}
                {hasLongDescription ? (
                  <>
                    {" "}
                    <button
                      type="button"
                      className="inline h-auto border-0 bg-transparent p-0 text-sm font-medium text-primary transition-colors hover:text-primary/80"
                      onClick={() =>
                        setIsDescriptionExpanded((current) => !current)
                      }
                    >
                      {isDescriptionExpanded
                        ? t("catalogue.detail.showLess")
                        : t("catalogue.detail.showMore")}
                    </button>
                  </>
                ) : null}
              </p>
            </div>
          ) : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap">
            <Button
              type="button"
              className="h-9 w-full rounded-lg px-4 text-sm font-semibold sm:w-auto sm:min-w-[9rem]"
              onClick={() => setContactOpen(true)}
            >
              {t("catalogue.detail.contactSeller")}
            </Button>
            <Button
              asChild
              variant="secondary"
              className="h-9 w-full rounded-lg border border-brand-border bg-muted/40 px-4 text-sm font-semibold text-brand-text hover:bg-muted sm:w-auto"
            >
              <Link href={businessHref}>
                {t("catalogue.detail.viewBusinessPage", { name: businessName })}
              </Link>
            </Button>
          </div>

          <ReportCatalogItemButton
            kind={entry.kind}
            itemId={entry.item.id}
            className="self-start"
          />
        </div>
      </div>
    </article>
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
