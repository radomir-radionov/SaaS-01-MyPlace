"use client";

import { useState } from "react";
import { ChevronRight, GripVertical, ShoppingCart } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  PageWorkspaceEditButton,
  editableCatalogueItemShellClasses,
} from "@/domains/business/components/page-workspace-edit-control";
import { cn } from "@/shared/lib/utils";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import { CatalogueItemRating } from "@/domains/business/components/catalogue-item-rating";
import {
  formatCataloguePrice,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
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
}: BusinessCatalogueItemCardProps) {
  const t = useTranslations("business");
  const { item } = entry;
  const isService = entry.kind === "service";
  const ctaLabel = isService ? t("catalogue.book") : t("catalogue.purchase");
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(item.image) && !imageFailed;
  const formattedPrice = formatCataloguePrice(item.price);

  return (
    <motion.div
      whileHover={{ y: -2 }}
      role="button"
      tabIndex={0}
      onClick={() => onSelect(entry)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(entry);
        }
      }}
      className={cn(
        "business-card group relative flex cursor-pointer items-stretch gap-5 p-4 outline-none transition-[transform,box-shadow,border-color,background-color] duration-300",
        editableCatalogueItemShellClasses(editable, isEditing),
        !editable &&
          "hover:border-brand-accent hover:bg-neutral-50/80 hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
      )}
    >
      {dragHandleProps ? (
        <button
          type="button"
          className="absolute left-3 top-3 z-10 flex h-8 w-8 cursor-grab items-center justify-center rounded-full bg-white/90 text-brand-muted shadow-sm active:cursor-grabbing hover:bg-white hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2"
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
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-brand-border bg-neutral-100">
        {showImage && item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="flex h-full items-center justify-center px-2 text-center text-[10px] font-medium text-brand-muted">
            {t("noPhotoYet")}
          </span>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col py-1">
        <div className="mb-2 flex items-start justify-between gap-3">
          <h4
            className={cn(
              "text-lg font-bold tracking-tight transition-colors",
              isEditing ? "text-brand-accent" : "group-hover:text-brand-accent",
            )}
          >
            {item.name}
          </h4>
          {formattedPrice ? (
            <span className="shrink-0 font-bold text-brand-accent">{formattedPrice}</span>
          ) : null}
        </div>
        <p className="mb-2 line-clamp-2 flex-1 text-sm leading-relaxed text-brand-muted">
          {item.description}
        </p>
        <CatalogueItemRating
          averageRating={item.averageRating}
          reviewCount={item.reviewCount}
          className="mb-3"
        />
        <div
          className={cn(
            "mt-auto flex items-center gap-2",
            onAddToCart ? "justify-between" : "justify-end",
          )}
        >
          {onAddToCart ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="business-btn-secondary h-8 shrink-0 cursor-pointer text-[10px] font-bold uppercase tracking-widest group-hover:border-brand-accent/40 group-hover:bg-white"
              disabled={isInCart}
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart(entry);
              }}
            >
              <ShoppingCart className="mr-1 size-3.5" aria-hidden />
              {isInCart ? t("catalogue.inCart") : t("catalogue.addToCart")}
            </Button>
          ) : null}
          <div className="flex items-center gap-2">
            {editable && editLabel && onEdit ? (
              <PageWorkspaceEditButton
                label={editLabel}
                placement="inline"
                stopPropagation
                onClick={() => onEdit(entry)}
                aria-label={editLabel}
              />
            ) : null}
            <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-brand-primary transition-all group-hover:gap-2 group-hover:text-brand-accent">
              {ctaLabel}
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
