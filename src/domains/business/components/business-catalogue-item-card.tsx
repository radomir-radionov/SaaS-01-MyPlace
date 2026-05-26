"use client";

import { GripVertical, ShoppingCart } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import {
  PageWorkspaceEditButton,
  editableCatalogueItemShellClasses,
} from "@/domains/business/components/page-workspace-edit-control";
import { cn } from "@/shared/lib/utils";
import { CatalogueItemRating } from "@/domains/business/components/catalogue-item-rating";
import {
  formatCataloguePrice,
  getCatalogueItemCategory,
  UNCATEGORIZED,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { CatalogSearchCardImageCta } from "@/domains/business/components/catalog-search-card-image-cta";

export type BusinessCatalogueItemCardProps = {
  entry: CatalogueItem;
  onSelect: (entry: CatalogueItem) => void;
  onEdit?: (entry: CatalogueItem) => void;
  editable?: boolean;
  editLabel?: string;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
  dragHandleLabel?: string;
  isEditing?: boolean;
  onAddToCart?: (entry: CatalogueItem) => void;
  isInCart?: boolean;
  formatCategory?: (category: string) => string;
  className?: string;
};

export function BusinessCatalogueItemCard({
  entry,
  onSelect,
  onEdit,
  editable = false,
  editLabel,
  dragHandleProps,
  dragHandleLabel,
  isEditing = false,
  onAddToCart,
  isInCart = false,
  formatCategory,
  className,
}: BusinessCatalogueItemCardProps) {
  const t = useTranslations("business");
  const { item } = entry;
  const isService = entry.kind === "service";
  const formattedPrice = formatCataloguePrice(item.price, undefined, item.currency) ?? item.price;
  const category = getCatalogueItemCategory(entry);
  const categoryLabel =
    category === UNCATEGORIZED
      ? t("otherCategory")
      : formatCategory
        ? formatCategory(category)
        : category;
  const imageFallback = (
    <CatalogMediaPlaceholder variant={isService ? "service" : "product"} />
  );

  const openDetail = () => onSelect(entry);

  return (
    <motion.article
      whileHover={editable ? undefined : { y: -2 }}
      role="button"
      tabIndex={0}
      onClick={openDetail}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openDetail();
        }
      }}
      className={cn(
        "business-card group flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] outline-none transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        editableCatalogueItemShellClasses(editable, isEditing),
        className,
      )}
    >
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-muted/30">
        {dragHandleProps ? (
          <button
            type="button"
            className="absolute left-2 top-2 z-10 flex h-9 w-9 cursor-grab items-center justify-center rounded-full bg-white/90 text-brand-muted shadow-sm active:cursor-grabbing hover:bg-white hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2"
            aria-label={dragHandleLabel}
            {...dragHandleProps}
            onClick={(e) => {
              e.stopPropagation();
              dragHandleProps.onClick?.(e);
            }}
          >
            <GripVertical className="size-4" aria-hidden />
          </button>
        ) : null}
        {onAddToCart ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onAddToCart(entry);
            }}
            className={cn(
              "absolute right-2 top-2 z-10 flex h-10 w-10 items-center justify-center rounded-full transition-colors",
              isInCart
                ? "bg-white text-foreground shadow-md ring-1 ring-black/10 hover:bg-white/95"
                : "bg-black/50 text-white hover:bg-black/70",
            )}
            aria-label={
              isInCart
                ? t("catalogue.removeFromCart")
                : t("catalogue.addToCart")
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
            sizes="(max-width: 768px) 50vw, 25vw"
            className="transition-transform duration-300 group-hover:scale-[1.02]"
            fallback={imageFallback}
          />
        ) : (
          imageFallback
        )}
        <CatalogSearchCardImageCta label={t("catalogue.viewDetails")} />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 flex-1 line-clamp-2 text-base font-semibold leading-snug text-foreground">
            {item.name}
          </h3>
          <span className="shrink-0 text-2xl font-semibold tracking-tight tabular-nums text-price">
            {formattedPrice}
          </span>
        </div>
        <CatalogueItemRating
          averageRating={item.averageRating}
          reviewCount={item.reviewCount}
          className="text-sm"
        />
        {categoryLabel ? (
          <span className="catalog-category-pill w-fit">{categoryLabel}</span>
        ) : null}
        {editable && editLabel && onEdit ? (
          <div className="mt-auto pt-1" onClick={(e) => e.stopPropagation()}>
            <PageWorkspaceEditButton
              label={editLabel}
              placement="inline"
              stopPropagation
              onClick={() => onEdit(entry)}
              aria-label={editLabel}
            />
          </div>
        ) : null}
      </div>
    </motion.article>
  );
}
