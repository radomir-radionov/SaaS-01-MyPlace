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
  BUSINESS_CATALOGUE_CARD_IMAGE_CLASS,
  BUSINESS_CATALOGUE_CARD_SIZE_CLASS,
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
        BUSINESS_CATALOGUE_CARD_SIZE_CLASS,
        className,
      )}
    >
      <div
        className={cn(
          "relative w-full shrink-0 overflow-hidden bg-muted/30",
          BUSINESS_CATALOGUE_CARD_IMAGE_CLASS,
        )}
      >
        {item.image ? (
          <CatalogImage
            src={item.image}
            fill
            sizes="210px"
            className="transition-transform duration-300 group-hover:scale-[1.02]"
            fallback={imageFallback}
          />
        ) : (
          imageFallback
        )}
        <CatalogSearchCardImageCta label={tBusiness("catalogue.viewDetails")} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1.5 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 flex-1 line-clamp-2 text-base font-semibold leading-snug text-foreground">
            {item.name}
          </h3>
          <span className={catalogPriceClassName}>{formattedPrice}</span>
        </div>
        <p className="line-clamp-1 text-sm text-muted-foreground">{business.name}</p>
        <div className="mt-auto pt-1">
          {item.category ? (
            <span className="catalog-category-pill w-fit">{item.category}</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
