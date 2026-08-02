"use client";

import { createElement } from "react";
import { useRouter } from "@/shared/i18n/navigation";
import type { CatalogSearchBusinessHit } from "@/domains/business/schemas";
import { BusinessDisplayName } from "@/domains/business/components/business-display-name";
import { useBusinessCategoryLabel } from "@/domains/business/hooks/use-business-category-label";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { CatalogItemCardViewPageAction } from "@/domains/business/components/catalog-item-card-view-page-action";
import {
  getBusinessCategoryIcon,
  getBusinessCategoryIconClassName,
} from "@/domains/business/business-category-icons";
import {
  CATALOG_SEARCH_PAGE_BODY_CLASS,
  CATALOG_SEARCH_PAGE_CARD_ASPECT_CLASS,
  CATALOG_SEARCH_PAGE_IMAGE_ASPECT_CLASS,
  CATALOG_SEARCH_PAGE_META_CLASS,
  CATALOG_SEARCH_PAGE_TITLE_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { CATALOG_BUSINESS_CARD_IMAGE_SIZES } from "@/domains/business/lib/catalog-business-card-image";
import { cn } from "@/shared/lib/utils";

type CatalogSearchBusinessCardProps = Readonly<{
  business: CatalogSearchBusinessHit;
  className?: string;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  loading?: "eager" | "lazy";
}>;

export function CatalogSearchBusinessCard({
  business,
  className,
  priority = false,
  fetchPriority,
  loading,
}: CatalogSearchBusinessCardProps) {
  const router = useRouter();
  const categoryLabel = useBusinessCategoryLabel(business.category);
  const CategoryIcon = getBusinessCategoryIcon(business.category);
  const categoryColorClass = getBusinessCategoryIconClassName(business.category);
  const heroUrl = business.banner ?? business.logo;
  const imageFallback = (
    <CatalogMediaPlaceholder
      variant="business"
      iconClassName="size-8 opacity-50 sm:size-9"
    />
  );
  const addressLabel = business.address?.trim() || null;
  const businessHref = `/business/${business.slug}`;

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => router.push(businessHref)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          router.push(businessHref);
        }
      }}
      className={cn(
        "business-card group relative flex h-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] outline-none transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        CATALOG_SEARCH_PAGE_CARD_ASPECT_CLASS,
        className,
      )}
    >
      <div className={CATALOG_SEARCH_PAGE_IMAGE_ASPECT_CLASS}>
        {heroUrl ? (
          <CatalogImage
            src={heroUrl}
            fill
            priority={priority}
            fetchPriority={fetchPriority}
            loading={loading}
            sizes={CATALOG_BUSINESS_CARD_IMAGE_SIZES}
            className="transition-transform duration-300 group-hover:scale-[1.02]"
            fallback={imageFallback}
          />
        ) : (
          imageFallback
        )}
        <CatalogItemCardViewPageAction
          slug={business.slug}
          className="p-2"
          buttonClassName="!h-8 text-[0.6875rem] tracking-wide"
        />
      </div>

      <div className={CATALOG_SEARCH_PAGE_BODY_CLASS}>
        <p className={CATALOG_SEARCH_PAGE_TITLE_CLASS}>
          <BusinessDisplayName name={business.name} slug={business.slug} />
        </p>
        <div
          className={cn(
            "flex min-w-0 items-center gap-1.5",
            CATALOG_SEARCH_PAGE_META_CLASS,
            categoryColorClass,
          )}
        >
          {CategoryIcon ? (
            createElement(CategoryIcon, {
              className: "size-4 shrink-0",
              strokeWidth: 2,
              "aria-hidden": true,
            })
          ) : null}
          <span className="min-w-0 truncate font-medium">{categoryLabel}</span>
        </div>
        <p
          className={cn(
            "line-clamp-1 min-h-5 text-muted-foreground",
            CATALOG_SEARCH_PAGE_META_CLASS,
          )}
          aria-hidden={!addressLabel}
        >
          {addressLabel ?? "\u00A0"}
        </p>
      </div>
    </article>
  );
}
