"use client";

import { ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import type {
  CatalogSearchProductHit,
  CatalogSearchServiceHit,
} from "@/domains/business/schemas";
import { formatCataloguePrice } from "@/domains/business/components/business-catalogue-utils";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { CatalogSearchCardImageCta } from "@/domains/business/components/catalog-search-card-image-cta";
import { cn } from "@/shared/lib/utils";

type CatalogSearchItemCardProps = Readonly<{
  hit: CatalogSearchServiceHit | CatalogSearchProductHit;
  onSelect: () => void;
  className?: string;
  onAddToCart?: () => void;
  isInCart?: boolean;
}>;

export function CatalogSearchItemCard({
  hit,
  onSelect,
  className,
  onAddToCart,
  isInCart = false,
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
        "business-card group flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] outline-none transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        className,
      )}
    >
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-muted/30">
        {onAddToCart ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onAddToCart();
            }}
            className={cn(
              "absolute right-2 top-2 z-10 flex h-10 w-10 items-center justify-center rounded-full transition-colors",
              isInCart
                ? "bg-white text-foreground shadow-md ring-1 ring-black/10 hover:bg-white/95"
                : "bg-black/50 text-white hover:bg-black/70",
            )}
            aria-label={
              isInCart
                ? tBusiness("catalogue.removeFromCart")
                : tBusiness("catalogue.addToCart")
            }
            aria-pressed={isInCart}
          >
            <ShoppingCart
              className={cn(
                "h-5 w-5",
                isInCart ? "fill-current text-foreground" : "text-white",
              )}
              aria-hidden
            />
          </button>
        ) : null}
        {item.image ? (
          <CatalogImage
            src={item.image}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="transition-transform duration-300 group-hover:scale-[1.02]"
            fallback={imageFallback}
          />
        ) : (
          imageFallback
        )}
        <CatalogSearchCardImageCta label={tBusiness("catalogue.viewDetails")} />
      </div>

      <div className="flex flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 flex-1 line-clamp-2 text-base font-semibold leading-snug text-foreground">
            {item.name}
          </h3>
          <span className="shrink-0 text-2xl font-semibold tracking-tight tabular-nums text-price">
            {formattedPrice}
          </span>
        </div>
        <p className="line-clamp-1 text-sm text-muted-foreground">{business.name}</p>
        {item.category ? (
          <span className="catalog-category-pill">{item.category}</span>
        ) : null}
      </div>
    </article>
  );
}
