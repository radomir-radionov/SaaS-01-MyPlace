"use client";

import { useTranslations } from "next-intl";
import type {
  CatalogSearchProductHit,
  CatalogSearchServiceHit,
} from "@/domains/business/schemas";
import {
  catalogPriceClassName,
  formatCataloguePrice,
} from "@/domains/business/components/business-catalogue-utils";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { CatalogSearchCardImageCta } from "@/domains/business/components/catalog-search-card-image-cta";
import {
  CATALOG_SEARCH_ITEM_CARD_ASPECT_CLASS,
  CATALOG_SEARCH_ITEM_CARD_BODY_CLASS,
  CATALOG_SEARCH_ITEM_CARD_IMAGE_ASPECT_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { cn } from "@/shared/lib/utils";

type CatalogSearchItemCardProps = Readonly<{
  hit: CatalogSearchServiceHit | CatalogSearchProductHit;
  onSelect: () => void;
  className?: string;
}>;

export function CatalogSearchItemCard({
  hit,
  onSelect,
  className,
}: CatalogSearchItemCardProps) {
  const tBusiness = useTranslations("business");
  const isService = "service" in hit;
  const item = isService ? hit.service : hit.product;
  const { business } = hit;
  const formattedPrice = formatCataloguePrice(item.price, undefined, item.currency) ?? item.price;
  const imageFallback = (
    <CatalogMediaPlaceholder variant={isService ? "service" : "product"} />
  );

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "business-card group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] outline-none transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        CATALOG_SEARCH_ITEM_CARD_ASPECT_CLASS,
        className,
      )}
    >
      <div className={CATALOG_SEARCH_ITEM_CARD_IMAGE_ASPECT_CLASS}>
        {item.image ? (
          <CatalogImage
            src={item.image}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="transition-transform duration-300 group-hover:scale-[1.02]"
            fallback={imageFallback}
          />
        ) : (
          imageFallback
        )}
        <CatalogSearchCardImageCta label={tBusiness("catalogue.viewDetails")} />
      </div>

      <div className={CATALOG_SEARCH_ITEM_CARD_BODY_CLASS}>
        <div className="flex items-center justify-between gap-2 xl:gap-3">
          <h3 className="min-w-0 flex-1 truncate text-sm font-semibold leading-snug text-foreground xl:text-base">
            {item.name}
          </h3>
          <span
            className={cn(
              catalogPriceClassName,
              "text-lg xl:text-2xl",
            )}
          >
            {formattedPrice}
          </span>
        </div>
        <p className="line-clamp-1 text-xs text-muted-foreground xl:text-sm">
          {business.name}
        </p>
        <div className="mt-auto pt-1">
          {item.category ? (
            <span className="catalog-category-pill w-fit">{item.category}</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
