"use client";

import { GripVertical, Pencil, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { editableCatalogueItemShellClasses } from "@/domains/business/components/page-workspace-edit-control";
import { cn } from "@/shared/lib/utils";
import {
  catalogPriceClassName,
  getCatalogueItemGalleryImages,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { CatalogueCardImageGallery } from "@/domains/business/components/catalogue-card-image-gallery";
import { CataloguePrice } from "@/domains/business/components/catalogue-price";
import { CatalogueSaleBadge } from "@/domains/business/components/catalogue-sale-badge";
import { isCatalogItemOnSale } from "@/domains/business/lib/catalog-sale";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { CatalogSearchCardImageCta } from "@/domains/business/components/catalog-search-card-image-cta";
import {
  BUSINESS_CATALOGUE_CARD_BODY_CLASS,
  BUSINESS_CATALOGUE_CARD_IMAGE_CLASS,
  BUSINESS_CATALOGUE_CARD_SIZE_CLASS,
  BUSINESS_CATALOGUE_CARD_TITLE_CLASS,
} from "@/domains/business/components/business-catalogue-grid";

/** Scoped to each catalogue card — avoids page-level `group` triggering pulse on every tile. */
export const CATALOGUE_CARD_HOVER_GROUP = "catalog-card";

/** Edit / drag controls on catalogue cards — visible on hover (always on small screens). */
const catalogueCardHoverControlClass =
  "pointer-events-none opacity-0 transition-opacity group-hover/catalog-card:pointer-events-auto group-hover/catalog-card:opacity-100 group-focus-within/catalog-card:pointer-events-auto group-focus-within/catalog-card:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 max-sm:pointer-events-auto max-sm:opacity-100";

const catalogueCardActionIconClass = "size-3.5 shrink-0";

const catalogueCardActionButtonClass =
  "flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1";

const catalogueCardDragActionClass = cn(
  catalogueCardActionButtonClass,
  "touch-none cursor-grab active:cursor-grabbing",
);

const catalogueCardDeleteActionClass = cn(
  catalogueCardActionButtonClass,
  "hover:bg-destructive/10 hover:text-destructive",
);

const catalogueCardTopActionsClass = cn(
  "absolute right-2 top-2 z-20 flex items-center gap-0.5 rounded-full border border-border/50 bg-background/90 p-0.5 shadow-sm backdrop-blur-md",
  catalogueCardHoverControlClass,
);

export type BusinessCatalogueItemCardProps = {
  entry: CatalogueItem;
  onSelect: (entry: CatalogueItem) => void;
  onEdit?: (entry: CatalogueItem) => void;
  onDelete?: (entry: CatalogueItem) => void;
  editable?: boolean;
  editLabel?: string;
  deleteLabel?: string;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
  dragHandleLabel?: string;
  isEditing?: boolean;
  formatCategory?: (category: string) => string;
  className?: string;
};

export function BusinessCatalogueItemCard({
  entry,
  onSelect,
  onEdit,
  onDelete,
  editable = false,
  editLabel,
  deleteLabel,
  dragHandleProps,
  dragHandleLabel,
  isEditing = false,
  className,
}: BusinessCatalogueItemCardProps) {
  const t = useTranslations("business");
  const { item } = entry;
  const isService = entry.kind === "service";
  const imageFallback = (
    <CatalogMediaPlaceholder
      variant={isService ? "service" : "product"}
      emphasis="raised"
    />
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
        "business-card group/catalog-card relative cursor-pointer rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] outline-none transition-[transform,box-shadow,border-color] duration-300",
        BUSINESS_CATALOGUE_CARD_SIZE_CLASS,
        "overflow-hidden",
        editable
          ? "hover:-translate-y-0 hover:shadow-[0_1px_2px_hsl(0_0%_0%/0.04)]"
          : "hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        editableCatalogueItemShellClasses(editable, isEditing),
        className,
      )}
    >
      {editable &&
      (dragHandleProps || onEdit || onDelete) &&
      (dragHandleLabel || editLabel || deleteLabel) ? (
        <div
          className={cn(
            catalogueCardTopActionsClass,
            isEditing && "pointer-events-auto opacity-100",
          )}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {dragHandleProps ? (
            <button
              type="button"
              className={catalogueCardDragActionClass}
              aria-label={dragHandleLabel}
              {...dragHandleProps}
              onClick={(e) => {
                e.stopPropagation();
                dragHandleProps.onClick?.(e);
              }}
            >
              <GripVertical className={catalogueCardActionIconClass} aria-hidden />
            </button>
          ) : null}
          {onEdit && editLabel ? (
            <button
              type="button"
              className={catalogueCardActionButtonClass}
              onClick={() => onEdit(entry)}
              aria-label={editLabel}
              title={editLabel}
            >
              <Pencil className={catalogueCardActionIconClass} strokeWidth={1.75} aria-hidden />
            </button>
          ) : null}
          {onDelete && deleteLabel ? (
            <button
              type="button"
              className={catalogueCardDeleteActionClass}
              onClick={() => onDelete(entry)}
              aria-label={deleteLabel}
              title={deleteLabel}
            >
              <Trash2 className={catalogueCardActionIconClass} strokeWidth={1.75} aria-hidden />
            </button>
          ) : null}
        </div>
      ) : null}
      <div className={BUSINESS_CATALOGUE_CARD_IMAGE_CLASS}>
        <CatalogueCardImageGallery
          images={getCatalogueItemGalleryImages(item)}
          fallback={imageFallback}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          hoverScaleClassName="transition-transform duration-300 group-hover/catalog-card:scale-[1.02]"
        />
        {isCatalogItemOnSale(item.price, item.compareAtPrice) ? (
          <CatalogueSaleBadge label={t("catalogue.saleBadge")} />
        ) : null}
        <CatalogSearchCardImageCta
          label={t("catalogue.viewDetails")}
          hoverGroup={CATALOGUE_CARD_HOVER_GROUP}
        />
      </div>

      <div className={BUSINESS_CATALOGUE_CARD_BODY_CLASS}>
        <CataloguePrice
          price={item.price}
          compareAtPrice={item.compareAtPrice}
          emptyLabel={t("catalogue.priceOnRequest")}
          currency={item.currency}
          className={cn(catalogPriceClassName, "self-start leading-none")}
        />
        <h3 className={BUSINESS_CATALOGUE_CARD_TITLE_CLASS}>
          {item.name}
        </h3>
      </div>
    </motion.article>
  );
}
