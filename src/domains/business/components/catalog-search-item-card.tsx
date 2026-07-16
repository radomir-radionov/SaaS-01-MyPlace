"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import type {
  CatalogSearchProductHit,
  CatalogSearchServiceHit,
} from "@/domains/business/schemas";
import {
  catalogPriceClassName,
  formatCataloguePriceDisplay,
} from "@/domains/business/components/business-catalogue-utils";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { CatalogItemCardRequestAction } from "@/domains/business/components/catalog-item-card-request-action";
import { CatalogItemCardFavoriteAction } from "@/domains/business/components/catalog-item-card-favorite-action";
import { CatalogSearchCardImageCta } from "@/domains/business/components/catalog-search-card-image-cta";
import { BusinessDisplayName } from "@/domains/business/components/business-display-name";
import {
  CATALOG_SEARCH_ITEM_CARD_BODY_CLASS,
  CATALOG_SEARCH_ITEM_CARD_IMAGE_ASPECT_CLASS,
  CATALOG_SEARCH_ITEM_CARD_SHELL_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import {
  displayAverageRating,
  hasCatalogueItemRating,
} from "@/domains/business/components/catalogue-rating-utils";
import { cn } from "@/shared/lib/utils";

type CatalogSearchItemCardProps = Readonly<{
  hit: CatalogSearchServiceHit | CatalogSearchProductHit;
  onSelect: () => void;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  loading?: "eager" | "lazy";
  requestAction?: Readonly<{
    isInRequest: boolean;
    onToggle: () => void;
  }>;
  favoriteAction?: Readonly<{
    isFavorite: boolean;
    onToggle: () => void;
  }>;
  className?: string;
}>;

export function CatalogSearchItemCard({
  hit,
  onSelect,
  priority = false,
  fetchPriority,
  loading,
  requestAction,
  favoriteAction,
  className,
}: CatalogSearchItemCardProps) {
  const tBusiness = useTranslations("business");
  const tHomeCard = useTranslations("home.card");
  const isService = "service" in hit;
  const item = isService ? hit.service : hit.product;
  const { business } = hit;
  const formattedPrice = formatCataloguePriceDisplay(
    item.price,
    tBusiness("catalogue.priceOnRequest"),
    undefined,
    item.currency,
  );
  const displayRatingValue = item.averageRating;
  const displayReviewCount = item.reviewCount;
  const hasRating = hasCatalogueItemRating({
    averageRating: displayRatingValue,
    reviewCount: displayReviewCount,
  });
  const ratingLabel =
    displayAverageRating(displayRatingValue, displayReviewCount) ?? "0";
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
        "business-card group cursor-pointer rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] outline-none transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        CATALOG_SEARCH_ITEM_CARD_SHELL_CLASS,
        className,
      )}
    >
      <div className={CATALOG_SEARCH_ITEM_CARD_IMAGE_ASPECT_CLASS}>
        {item.image ? (
          <CatalogImage
            src={item.image}
            fill
            priority={priority}
            fetchPriority={fetchPriority}
            loading={loading}
            sizes="(max-width: 420px) 100vw, (max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="transition-transform duration-300 group-hover:scale-[1.02]"
            fallback={imageFallback}
          />
        ) : (
          imageFallback
        )}
        {favoriteAction ? (
          <CatalogItemCardFavoriteAction
            isFavorite={favoriteAction.isFavorite}
            onToggle={favoriteAction.onToggle}
          />
        ) : null}
        <CatalogSearchCardImageCta label={tBusiness("catalogue.viewDetails")} />
      </div>

      <div className={CATALOG_SEARCH_ITEM_CARD_BODY_CLASS}>
        <span className={cn(catalogPriceClassName, "self-start leading-none")}>
          {formattedPrice}
        </span>
        <p className="line-clamp-1 text-sm leading-snug xl:text-base">
          <BusinessDisplayName
            name={business.name}
            slug={business.slug}
            className="font-semibold text-foreground"
          />
          <span className="font-normal text-muted-foreground"> / {item.name}</span>
        </p>
        <div className="flex items-center gap-1 text-xs xl:text-sm">
          <Star
            className={cn(
              "size-3.5 shrink-0 xl:size-4",
              hasRating
                ? "fill-amber-400 text-amber-400"
                : "text-muted-foreground",
            )}
            aria-hidden
          />
          <span
            className={cn(
              "font-semibold tabular-nums",
              hasRating ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {ratingLabel}
          </span>
          <span
            className={cn(
              "text-muted-foreground",
              hasRating ? "inline" : "hidden",
            )}
          >
            {" · "}
            {tHomeCard("reviews", { count: displayReviewCount })}
          </span>
        </div>
        <div className="mt-auto flex flex-col gap-2 pt-1">
          {requestAction ? (
            <CatalogItemCardRequestAction
              isInRequest={requestAction.isInRequest}
              onToggle={requestAction.onToggle}
              className="pt-0"
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
