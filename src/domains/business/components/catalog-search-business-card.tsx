"use client";

import { Star, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import type { CatalogSearchBusinessHit } from "@/domains/business/schemas";
import {
  formatAverageRating,
  hasCatalogueItemRating,
} from "@/domains/business/components/catalogue-rating-utils";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { CatalogSearchCardImageCta } from "@/domains/business/components/catalog-search-card-image-cta";
import { cn } from "@/shared/lib/utils";

type CatalogSearchBusinessCardProps = Readonly<{
  business: CatalogSearchBusinessHit;
  className?: string;
  follow?: {
    isFollowing: boolean;
    onToggle: () => void;
  };
}>;

export function CatalogSearchBusinessCard({
  business,
  className,
  follow,
}: CatalogSearchBusinessCardProps) {
  const t = useTranslations("home.card");
  const tHome = useTranslations("home");
  const tBusiness = useTranslations("business");
  const heroUrl = business.banner ?? business.logo;
  const imageFallback = <CatalogMediaPlaceholder variant="business" />;
  const hasRating = hasCatalogueItemRating({
    averageRating: business.averageRating,
    reviewCount: business.reviewCount,
  });
  const addressLabel = business.address?.trim() || null;

  return (
    <Link
      href={`/business/${business.slug}`}
      className={cn(
        "business-card group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        className,
      )}
    >
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-muted/30">
        {follow ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              follow.onToggle();
            }}
            className={cn(
              "absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full transition-colors",
              follow.isFollowing
                ? "bg-white text-foreground shadow-md ring-1 ring-black/10 hover:bg-white/95"
                : "bg-black/50 text-white hover:bg-black/70",
            )}
            aria-label={
              follow.isFollowing
                ? tBusiness("profile.following")
                : tBusiness("profile.follow")
            }
            aria-pressed={follow.isFollowing}
          >
            <UserPlus
              className={cn(
                "h-4 w-4",
                follow.isFollowing
                  ? "fill-current text-foreground"
                  : "text-white",
              )}
              aria-hidden
            />
          </button>
        ) : null}
        {heroUrl ? (
          <CatalogImage
            src={heroUrl}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="transition-transform duration-300 group-hover:scale-[1.02]"
            fallback={imageFallback}
          />
        ) : (
          imageFallback
        )}
        <CatalogSearchCardImageCta label={tHome("viewPage")} />
      </div>

      <div className="flex flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 flex-1 line-clamp-2 text-base font-semibold leading-snug text-foreground">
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
            <div className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
              <Star className="size-4 shrink-0" aria-hidden />
              <span>{t("noRating")}</span>
            </div>
          )}
        </div>
        {addressLabel ? (
          <p className="line-clamp-2 text-sm text-muted-foreground">{addressLabel}</p>
        ) : null}
        <p className="line-clamp-1 text-sm text-muted-foreground">
          <span>{business.category}</span>
          {hasRating ? (
            <>
              <span className="px-1.5" aria-hidden>
                •
              </span>
              <span>{t("reviews", { count: business.reviewCount })}</span>
            </>
          ) : null}
        </p>
      </div>
    </Link>
  );
}
