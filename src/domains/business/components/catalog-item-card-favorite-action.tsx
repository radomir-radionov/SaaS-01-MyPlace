"use client";

import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/shared/lib/utils";

type CatalogItemCardFavoriteActionProps = Readonly<{
  isFavorite: boolean;
  onToggle: () => void;
  placement?: "overlay" | "inline";
  className?: string;
}>;

/** Always-visible favorites toggle on the card image; stops card click-through. */
export function CatalogItemCardFavoriteAction({
  isFavorite,
  onToggle,
  placement = "overlay",
  className,
}: CatalogItemCardFavoriteActionProps) {
  const t = useTranslations("business");

  return (
    <button
      type="button"
      data-cy="catalog-favorite-btn"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
      }}
      className={cn(
        "catalog-card-overlay-toggle flex items-center justify-center rounded-full transition-colors duration-200",
        placement === "overlay"
          ? "absolute right-2 top-2 z-10 h-8 w-8"
          : "relative h-11 w-11 shrink-0",
        isFavorite && "catalog-card-overlay-toggle-active",
        className,
      )}
      aria-label={
        isFavorite ? t("catalogue.inFavorites") : t("catalogue.addToFavorites")
      }
      aria-pressed={isFavorite}
    >
      <Heart
        className={cn("h-4 w-4", isFavorite && "fill-current")}
        aria-hidden
      />
    </button>
  );
}
