"use client";

import { useTranslations } from "next-intl";
import type {
  CatalogSearchProductHit,
  CatalogSearchServiceHit,
} from "@/domains/business/schemas";
import {
  catalogPriceClassName,
  getCatalogueItemGalleryImages,
} from "@/domains/business/components/business-catalogue-utils";
import { CatalogueCardImageGallery } from "@/domains/business/components/catalogue-card-image-gallery";
import { CataloguePrice } from "@/domains/business/components/catalogue-price";
import { CatalogueSaleBadge } from "@/domains/business/components/catalogue-sale-badge";
import { isCatalogItemOnSale } from "@/domains/business/lib/catalog-sale";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { CatalogSearchCardImageCta } from "@/domains/business/components/catalog-search-card-image-cta";
import { BusinessDisplayName } from "@/domains/business/components/business-display-name";
import {
  CATALOG_SEARCH_ITEM_CARD_BODY_CLASS,
  CATALOG_SEARCH_ITEM_CARD_IMAGE_ASPECT_CLASS,
  CATALOG_SEARCH_ITEM_CARD_SHELL_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { cn } from "@/shared/lib/utils";

type CatalogSearchItemCardProps = Readonly<{
  hit: CatalogSearchServiceHit | CatalogSearchProductHit;
  onSelect: () => void;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  loading?: "eager" | "lazy";
  className?: string;
}>;

export function CatalogSearchItemCard({
  hit,
  onSelect,
  priority = false,
  fetchPriority,
  loading,
  className,
}: CatalogSearchItemCardProps) {
  const tBusiness = useTranslations("business");
  const isService = "service" in hit;
  const item = isService ? hit.service : hit.product;
  const { business } = hit;
  const imageFallback = (
    <CatalogMediaPlaceholder
      variant={isService ? "service" : "product"}
      emphasis="raised"
    />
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
        "business-card group cursor-pointer overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] outline-none transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        CATALOG_SEARCH_ITEM_CARD_SHELL_CLASS,
        className,
      )}
    >
      <div className={CATALOG_SEARCH_ITEM_CARD_IMAGE_ASPECT_CLASS}>
        <CatalogueCardImageGallery
          images={getCatalogueItemGalleryImages(item)}
          fallback={imageFallback}
          sizes="(max-width: 420px) 100vw, (max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          hoverScaleClassName="transition-transform duration-300 group-hover:scale-[1.02]"
          priority={priority}
          fetchPriority={fetchPriority}
          loading={loading}
        />
        {isCatalogItemOnSale(item.price, item.compareAtPrice) ? (
          <CatalogueSaleBadge label={tBusiness("catalogue.saleBadge")} />
        ) : null}
        <CatalogSearchCardImageCta label={tBusiness("catalogue.viewDetails")} />
      </div>

      <div className={CATALOG_SEARCH_ITEM_CARD_BODY_CLASS}>
        <CataloguePrice
          price={item.price}
          compareAtPrice={item.compareAtPrice}
          emptyLabel={tBusiness("catalogue.priceOnRequest")}
          currency={item.currency}
          className={cn(catalogPriceClassName, "self-start leading-none")}
        />
        <p className="line-clamp-1 text-sm leading-snug xl:text-base">
          <BusinessDisplayName
            name={business.name}
            slug={business.slug}
            className="font-semibold text-foreground"
          />
          <span className="font-normal text-muted-foreground"> / {item.name}</span>
        </p>
      </div>
    </article>
  );
}
