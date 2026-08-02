"use client";

import { Plus } from "lucide-react";

import {
  BUSINESS_CATALOGUE_CARD_BODY_CLASS,
  BUSINESS_CATALOGUE_CARD_IMAGE_CLASS,
  BUSINESS_CATALOGUE_CARD_SIZE_CLASS,
  BUSINESS_CATALOGUE_CARD_TITLE_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { catalogPriceClassName } from "@/domains/business/components/business-catalogue-utils";
import { CATALOGUE_ADD_ITEM_BTN } from "@/domains/business/components/catalogue-edit-actions";
import { cn } from "@/shared/lib/utils";

/** Invisible body lines — match typical price/title metrics on catalogue cards. */
const CATALOGUE_ADD_ITEM_PRICE_PLACEHOLDER = "BYN 0";
const CATALOGUE_ADD_ITEM_TITLE_PLACEHOLDER = "Service name";

type CatalogueAddItemTileProps = Readonly<{
  label: string;
  onClick: () => void;
  className?: string;
  disabled?: boolean;
  disabledHint?: string;
}>;

/** Non-sortable dashed card for adding a service/product in the catalogue grid. */
export function CatalogueAddItemTile({
  label,
  onClick,
  className,
  disabled = false,
  disabledHint,
}: CatalogueAddItemTileProps) {
  return (
    <button
      type="button"
      data-cy={CATALOGUE_ADD_ITEM_BTN}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-label={label}
      aria-disabled={disabled}
      title={disabled ? (disabledHint ?? label) : label}
      className={cn(
        "business-card group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-dashed border-border/70 bg-muted/20 text-brand-muted shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] outline-none transition-[border-color,background-color,color,box-shadow] duration-200",
        disabled
          ? "cursor-not-allowed opacity-50"
          : "cursor-pointer hover:border-border hover:bg-muted/35 hover:text-brand-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        BUSINESS_CATALOGUE_CARD_SIZE_CLASS,
        className,
      )}
    >
      <div className={cn(BUSINESS_CATALOGUE_CARD_IMAGE_CLASS, "bg-muted/25")} />
      <div className={BUSINESS_CATALOGUE_CARD_BODY_CLASS}>
        <span
          className={cn(
            catalogPriceClassName,
            "invisible self-start leading-none",
          )}
          aria-hidden
        >
          {CATALOGUE_ADD_ITEM_PRICE_PLACEHOLDER}
        </span>
        <span
          className={cn(
            BUSINESS_CATALOGUE_CARD_TITLE_CLASS,
            "invisible line-clamp-1",
          )}
          aria-hidden
        >
          {CATALOGUE_ADD_ITEM_TITLE_PLACEHOLDER}
        </span>
      </div>
      <span
        className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-2"
      >
        <span
          className="flex size-10 items-center justify-center rounded-full border border-border/70 bg-background/95 shadow-[0_1px_6px_hsl(0_0%_0%/0.1)] sm:size-11"
        >
          <Plus className="size-4 text-foreground/75" aria-hidden />
        </span>
        <span
          className={cn(
            BUSINESS_CATALOGUE_CARD_TITLE_CLASS,
            "text-center font-medium text-brand-muted group-hover:text-brand-text",
          )}
        >
          {label}
        </span>
      </span>
    </button>
  );
}
