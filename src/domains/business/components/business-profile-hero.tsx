"use client";

import { Heart, MapPin, MessageSquare, MoreHorizontal } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { useTranslations } from "next-intl";
import type { BusinessPublic } from "@/domains/business/schemas";
import { BusinessProfileRatingStat } from "@/domains/business/components/business-profile-rating-stat";

export type BusinessProfileBannerProps = {
  banner: string | null;
};

export function BusinessProfileBanner({ banner }: BusinessProfileBannerProps) {
  return (
    <div className="relative h-48 sm:h-64">
      {banner ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={banner}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="h-full w-full bg-gradient-to-br from-brand-accent/30 to-neutral-800/40" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
    </div>
  );
}

export type BusinessProfileCardProps = {
  business: BusinessPublic;
  slug: string;
  onFollow: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onMessage: () => void;
  onMore: () => void;
};

export function BusinessProfileCard({
  business,
  slug,
  onFollow,
  isFavorite,
  onToggleFavorite,
  onMessage,
  onMore,
}: BusinessProfileCardProps) {
  const t = useTranslations("business");

  return (
    <div className="business-card relative mb-8 overflow-hidden p-6 sm:px-10 sm:py-8">
      <div className="flex flex-col items-start gap-8 md:flex-row">
        <ProfileAvatar business={business} />
        <div className="min-w-0 flex-grow space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-3xl font-bold tracking-tight text-brand-text">
                {business.name}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-brand-muted">
                <span>@{business.slug}</span>
                <span aria-hidden>&bull;</span>
                <span className="text-brand-accent">{business.category}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onFollow}
                className="business-btn-primary"
              >
                {t("profile.follow")}
              </button>
              <button
                type="button"
                onClick={onToggleFavorite}
                className={cn(
                  "business-btn-secondary flex h-10 w-10 items-center justify-center !p-0",
                  isFavorite &&
                    "border-red-200 bg-red-50 text-red-500 hover:bg-red-100",
                )}
                aria-label={
                  isFavorite
                    ? t("profile.removeFromFavorites")
                    : t("profile.addToFavorites")
                }
                aria-pressed={isFavorite}
              >
                <Heart
                  className={cn("h-4 w-4", isFavorite && "fill-current")}
                />
              </button>
              <button
                type="button"
                onClick={onMessage}
                className="business-btn-secondary flex h-10 w-10 items-center justify-center !p-0"
                aria-label={t("profile.message")}
              >
                <MessageSquare className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onMore}
                className="business-btn-secondary flex h-10 w-10 items-center justify-center !p-0"
                aria-label={t("share")}
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </div>
          </div>

          <p className="max-w-2xl text-sm leading-relaxed text-brand-text/80">
            {business.description}
          </p>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-muted">
              <MapPin className="h-4 w-4 shrink-0" />
              {business.address}
            </div>
            <BusinessProfileRatingStat businessId={business.id} slug={slug} />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileAvatar({ business }: { business: BusinessPublic }) {
  return (
    <div className="relative shrink-0">
      <div className="h-32 w-32 overflow-hidden rounded-3xl border-4 border-white bg-white shadow-sm">
        {business.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={business.logo}
            alt={business.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-neutral-100 text-3xl font-bold text-brand-muted">
            {business.name.charAt(0)}
          </div>
        )}
      </div>
    </div>
  );
}
