"use client";

import { Star, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/shared/i18n/navigation";
import type { CatalogSearchBusinessHit } from "@/domains/business/schemas";
import {
  displayAverageRating,
  hasCatalogueItemRating,
} from "@/domains/business/components/catalogue-rating-utils";
import { BusinessDisplayName } from "@/domains/business/components/business-display-name";
import { useBusinessCategoryLabel } from "@/domains/business/hooks/use-business-category-label";
import { CatalogImage } from "@/domains/business/components/catalog-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { CatalogItemCardViewPageAction } from "@/domains/business/components/catalog-item-card-view-page-action";
import { getBusinessCategoryIconClassName } from "@/domains/business/business-category-icons";
import {
  CATALOG_SEARCH_PAGE_BODY_CLASS,
  CATALOG_SEARCH_PAGE_CARD_ASPECT_CLASS,
  CATALOG_SEARCH_PAGE_FOOTER_CLASS,
  CATALOG_SEARCH_PAGE_IMAGE_ASPECT_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { CATALOG_BUSINESS_CARD_IMAGE_SIZES } from "@/domains/business/lib/catalog-business-card-image";
import { cn } from "@/shared/lib/utils";

type CatalogSearchBusinessCardProps = Readonly<{
  business: CatalogSearchBusinessHit;
  className?: string;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  loading?: "eager" | "lazy";
  follow?: {
    isFollowing: boolean;
    onToggle: () => void;
  };
}>;

export function CatalogSearchBusinessCard({
  business,
  className,
  priority = false,
  fetchPriority,
  loading,
  follow,
}: CatalogSearchBusinessCardProps) {
  const t = useTranslations("home.card");
  const tBusiness = useTranslations("business");
  const router = useRouter();
  const categoryLabel = useBusinessCategoryLabel(business.category);
  const heroUrl = business.banner ?? business.logo;
  const imageFallback = <CatalogMediaPlaceholder variant="business" />;
  const hasRating = hasCatalogueItemRating({
    averageRating: business.averageRating,
    reviewCount: business.reviewCount,
  });
  const ratingLabel =
    displayAverageRating(business.averageRating, business.reviewCount) ?? "0";
  const addressLabel = business.address?.trim() || null;
  const businessHref = `/business/${business.slug}`;

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => router.push(businessHref)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          router.push(businessHref);
        }
      }}
      className={cn(
        "business-card group relative flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-[0_1px_2px_hsl(0_0%_0%/0.04)] outline-none transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-border hover:shadow-[0_12px_40px_hsl(0_0%_0%/0.08)]",
        CATALOG_SEARCH_PAGE_CARD_ASPECT_CLASS,
        className,
      )}
    >
      {follow ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            follow.onToggle();
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
          }}
          className={cn(
            "catalog-card-overlay-toggle absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-200",
            follow.isFollowing && "catalog-card-overlay-toggle-active",
          )}
          aria-label={
            follow.isFollowing
              ? tBusiness("profile.following")
              : tBusiness("profile.follow")
          }
          aria-pressed={follow.isFollowing}
        >
          <UserPlus className="h-4 w-4" aria-hidden />
        </button>
      ) : null}
      <div className={CATALOG_SEARCH_PAGE_IMAGE_ASPECT_CLASS}>
        {heroUrl ? (
          <CatalogImage
            src={heroUrl}
            fill
            priority={priority}
            fetchPriority={fetchPriority}
            loading={loading}
            sizes={CATALOG_BUSINESS_CARD_IMAGE_SIZES}
            className="transition-transform duration-300 group-hover:scale-[1.02]"
            fallback={imageFallback}
          />
        ) : (
          imageFallback
        )}
        <CatalogItemCardViewPageAction slug={business.slug} />
      </div>

      <div className={CATALOG_SEARCH_PAGE_BODY_CLASS}>
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 flex-1 line-clamp-1 text-base font-semibold leading-snug text-foreground">
            <BusinessDisplayName name={business.name} slug={business.slug} />
          </p>
          <div className="flex shrink-0 items-center gap-0.5 text-sm leading-none">
            <Star
              className={cn(
                "size-4 shrink-0",
                hasRating
                  ? "fill-amber-400 text-amber-400"
                  : "text-muted-foreground",
              )}
              aria-hidden
            />
            <span
              className={cn(
                "text-sm font-semibold tabular-nums",
                hasRating ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {ratingLabel}
            </span>
          </div>
        </div>
        <p className="line-clamp-1 min-h-5 text-sm leading-5 text-foreground/80">
          {addressLabel ?? "\u00A0"}
        </p>
        <p className={CATALOG_SEARCH_PAGE_FOOTER_CLASS}>
          <span className={cn("font-medium", getBusinessCategoryIconClassName(business.category))}>
            {categoryLabel}
          </span>
          <span className="px-1.5" aria-hidden>
            •
          </span>
          <span>{t("reviews", { count: business.reviewCount })}</span>
        </p>
      </div>
    </article>
  );
}
