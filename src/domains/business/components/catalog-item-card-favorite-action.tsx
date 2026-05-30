"use client";

import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/shared/lib/utils";

type CatalogItemCardFavoriteActionProps = Readonly<{
  isFavorite: boolean;
  onToggle: () => void;
  className?: string;
}>;

/** Always-visible favorites toggle on the card image; stops card click-through. */
export function CatalogItemCardFavoriteAction({
  isFavorite,
  onToggle,
  className,
}: CatalogItemCardFavoriteActionProps) {
  const t = useTranslations("business");

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={cn(
        "absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full transition-colors",
        isFavorite
          ? "bg-white text-foreground shadow-md ring-1 ring-black/10 hover:bg-white/95"
          : "bg-black/50 text-white hover:bg-black/70",
        className,
      )}
      aria-label={
        isFavorite ? t("catalogue.inFavorites") : t("catalogue.addToFavorites")
      }
      aria-pressed={isFavorite}
    >
      <Heart
        className={cn(
          "h-4 w-4",
          isFavorite ? "fill-current text-foreground" : "text-white",
        )}
        aria-hidden
      />
    </button>
  );
}
