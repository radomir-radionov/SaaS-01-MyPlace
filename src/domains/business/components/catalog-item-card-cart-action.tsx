"use client";

import { ShoppingCart } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/shared/lib/utils";

type CatalogItemCardCartActionProps = Readonly<{
  isInCart: boolean;
  onToggle: () => void;
  className?: string;
}>;

/** Always-visible cart toggle on the card image; stops card click-through. */
export function CatalogItemCardCartAction({
  isInCart,
  onToggle,
  className,
}: CatalogItemCardCartActionProps) {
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
        isInCart
          ? "bg-white text-foreground shadow-md ring-1 ring-black/10 hover:bg-white/95"
          : "bg-black/50 text-white hover:bg-black/70",
        className,
      )}
      aria-label={isInCart ? t("catalogue.inCart") : t("catalogue.addToCart")}
      aria-pressed={isInCart}
    >
      <ShoppingCart
        className={cn(
          "h-4 w-4",
          isInCart ? "fill-current text-foreground" : "text-white",
        )}
        aria-hidden
      />
    </button>
  );
}
