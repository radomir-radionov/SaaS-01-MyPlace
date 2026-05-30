"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  displayAverageRating,
  hasCatalogueItemRating,
  type CatalogueRatingFields,
} from "@/domains/business/components/catalogue-rating-utils";
import { cn } from "@/shared/lib/utils";

export type CatalogueItemRatingProps = CatalogueRatingFields & {
  size?: "sm" | "md";
  className?: string;
};

export function CatalogueItemRating({
  averageRating,
  reviewCount,
  size = "sm",
  className,
}: CatalogueItemRatingProps) {
  const t = useTranslations("business.catalogue");
  const hasRating = hasCatalogueItemRating({ averageRating, reviewCount });
  const formatted = displayAverageRating(averageRating, reviewCount);
  const starSize = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const textSize = size === "sm" ? "text-xs" : "text-sm";

  return (
    <div
      className={cn("flex items-center gap-1.5", textSize, className)}
      aria-label={`${formatted} out of 5, ${t("ratingCount", { count: reviewCount })}`}
    >
      <Star
        className={cn(
          starSize,
          hasRating
            ? "fill-amber-400 text-amber-400"
            : "text-brand-muted",
        )}
        aria-hidden
      />
      <span
        className={cn(
          "font-semibold",
          hasRating ? "text-brand-text" : "text-brand-muted",
        )}
      >
        {formatted}
      </span>
      <span className="text-brand-muted">
        ({t("ratingCount", { count: reviewCount })})
      </span>
    </div>
  );
}
