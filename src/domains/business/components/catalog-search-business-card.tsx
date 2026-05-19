"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import type { CatalogSearchBusinessHit } from "@/domains/business/schemas";
import {
  formatAverageRating,
  hasCatalogueItemRating,
} from "@/domains/business/components/catalogue-rating-utils";
import { cn } from "@/shared/lib/utils";

type CatalogSearchBusinessCardProps = Readonly<{
  business: CatalogSearchBusinessHit;
  featured?: boolean;
  className?: string;
}>;

export function CatalogSearchBusinessCard({
  business,
  featured = false,
  className,
}: CatalogSearchBusinessCardProps) {
  const t = useTranslations("home.card");
  const [imageFailed, setImageFailed] = useState(false);
  const heroUrl = business.banner ?? business.logo;
  const showImage = Boolean(heroUrl) && !imageFailed;
  const hasRating = hasCatalogueItemRating({
    averageRating: business.averageRating,
    reviewCount: business.reviewCount,
  });

  return (
    <Link
      href={`/business/${business.slug}`}
      className={cn(
        "business-card group flex h-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        className,
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
        {featured ? (
          <span className="absolute left-3 top-3 z-10 rounded-full bg-[#f5f0e8] px-2.5 py-0.5 text-xs font-medium text-foreground shadow-sm">
            {t("featured")}
          </span>
        ) : null}
        {showImage && heroUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={heroUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-brand-accent/25 via-neutral-200 to-neutral-300" />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
            {business.name}
          </h3>
          {hasRating && business.averageRating != null ? (
            <div className="flex shrink-0 items-center gap-1 text-sm">
              <Star
                className="size-4 fill-amber-400 text-amber-400"
                aria-hidden
              />
              <span className="font-semibold tabular-nums">
                {formatAverageRating(business.averageRating)}
              </span>
            </div>
          ) : (
            <span className="shrink-0 text-xs text-muted-foreground">
              {t("noRating")}
            </span>
          )}
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {business.address}
        </p>
        <p className="text-sm text-muted-foreground">
          <span>{business.category}</span>
          <span className="px-1.5" aria-hidden>
            •
          </span>
          <span>
            {hasRating
              ? t("reviews", { count: business.reviewCount })
              : t("noRating")}
          </span>
        </p>
      </div>
    </Link>
  );
}
