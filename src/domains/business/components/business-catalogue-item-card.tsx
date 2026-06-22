"use client";

import { GripVertical } from "lucide-react";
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
  catalogPriceClassName,
  formatCataloguePriceDisplay,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { CatalogItemCardRequestAction } from "@/domains/business/components/catalog-item-card-request-action";
import { CatalogItemCardFavoriteAction } from "@/domains/business/components/catalog-item-card-favorite-action";
import { CatalogSearchCardImageCta } from "@/domains/business/components/catalog-search-card-image-cta";
import {
  BUSINESS_CATALOGUE_CARD_BODY_CLASS,
  BUSINESS_CATALOGUE_CARD_IMAGE_CLASS,
  BUSINESS_CATALOGUE_CARD_SIZE_CLASS,
} from "@/domains/business/components/business-catalogue-grid";

export type BusinessCatalogueItemCardProps = {
  entry: CatalogueItem;
  onSelect: (entry: CatalogueItem) => void;
  onEdit?: (entry: CatalogueItem) => void;
  editable?: boolean;
  editLabel?: string;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
  dragHandleLabel?: string;
  isEditing?: boolean;
  formatCategory?: (category: string) => string;
  requestAction?: Readonly<{
    isInRequest: boolean;
    onToggle: () => void;
  }>;
  favoriteAction?: Readonly<{
    isFavorite: boolean;
    onToggle: () => void;
  }>;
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
  requestAction,
  favoriteAction,
  className,
}: BusinessCatalogueItemCardProps) {
  const t = useTranslations("business");
  const { item } = entry;
  const isService = entry.kind === "service";
  const formattedPrice = formatCataloguePriceDisplay(
    item.price,
    t("catalogue.priceOnRequest"),
    undefined,
    item.currency,
  );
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
        "business-card group cursor-pointer rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] outline-none transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        BUSINESS_CATALOGUE_CARD_SIZE_CLASS,
        editableCatalogueItemShellClasses(editable, isEditing),
        className,
      )}
    >
      <div className={BUSINESS_CATALOGUE_CARD_IMAGE_CLASS}>
        {dragHandleProps ? (
          <button
            type="button"
            className="absolute left-2 top-2 z-10 flex h-9 w-9 cursor-grab items-center justify-center rounded-full bg-background/90 text-brand-muted shadow-sm active:cursor-grabbing hover:bg-background hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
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
        {favoriteAction ? (
          <CatalogItemCardFavoriteAction
            isFavorite={favoriteAction.isFavorite}
            onToggle={favoriteAction.onToggle}
          />
        ) : null}
        <CatalogSearchCardImageCta label={t("catalogue.viewDetails")} />
      </div>

      <div className={BUSINESS_CATALOGUE_CARD_BODY_CLASS}>
        <span className={cn(catalogPriceClassName, "self-start leading-none")}>
          {formattedPrice}
        </span>
        <h3 className="line-clamp-1 text-sm font-semibold leading-snug text-foreground xl:text-base">
          {item.name}
        </h3>
        <CatalogueItemRating
          averageRating={item.averageRating}
          reviewCount={item.reviewCount}
          countDisplay="dot"
          className="text-sm"
        />
        <div className="mt-auto flex flex-col gap-2 pt-1">
          {requestAction ? (
            <CatalogItemCardRequestAction
              isInRequest={requestAction.isInRequest}
              onToggle={requestAction.onToggle}
              className="pt-0"
            />
          ) : null}
          {editable && editLabel && onEdit ? (
            <div onClick={(e) => e.stopPropagation()}>
              <PageWorkspaceEditButton
                label={editLabel}
                placement="inline"
                stopPropagation
                pulse={isEditing ? "never" : "always"}
                onClick={() => onEdit(entry)}
                aria-label={editLabel}
              />
            </div>
          ) : null}
        </div>
      </div>
    </motion.article>
  );
}
