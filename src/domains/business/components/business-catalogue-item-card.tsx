"use client";

import { GripVertical, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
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

/** Edit / drag controls on catalogue cards — visible on hover (always on small screens). */
const catalogueCardHoverControlClass =
  "pointer-events-none opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 max-sm:pointer-events-auto max-sm:opacity-100";

const catalogueCardCircleControlClass =
  "flex size-9 shrink-0 items-center justify-center rounded-full shadow-sm";

const catalogueCardNeutralOverlayControlClass =
  "cursor-pointer bg-background/90 text-brand-muted transition-[color,background-color,box-shadow] hover:bg-background hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const catalogueCardTopActionsClass = cn(
  "absolute left-2 top-2 z-20 flex items-center gap-1.5",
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
  onDelete,
  editable = false,
  editLabel,
  deleteLabel,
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
        "business-card group relative cursor-pointer rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] outline-none transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        BUSINESS_CATALOGUE_CARD_SIZE_CLASS,
        editable && "overflow-visible",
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
              className={cn(
                catalogueCardCircleControlClass,
                catalogueCardNeutralOverlayControlClass,
                "cursor-grab active:cursor-grabbing",
              )}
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
          {onEdit && editLabel ? (
            <PageWorkspaceEditButton
              label={editLabel}
              size="sm"
              placement="inline"
              stopPropagation
              pulse={isEditing ? "never" : "hover"}
              onClick={() => onEdit(entry)}
              aria-label={editLabel}
              className="size-9 shrink-0 p-0 [&_svg]:size-4 hover:brightness-[1.04] hover:shadow-[var(--shadow-logo-hover)]"
            />
          ) : null}
          {onDelete && deleteLabel ? (
            <button
              type="button"
              className={cn(
                catalogueCardCircleControlClass,
                catalogueCardNeutralOverlayControlClass,
              )}
              onClick={() => onDelete(entry)}
              aria-label={deleteLabel}
              title={deleteLabel}
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>
      ) : null}
      <div className={BUSINESS_CATALOGUE_CARD_IMAGE_CLASS}>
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
        </div>
      </div>
    </motion.article>
  );
}
