"use client";

import { Heart, MapPin, MessageSquare, MoreHorizontal } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import {
  PageWorkspaceEditBadge,
  PageWorkspaceEditButton,
  editableWorkspaceShellClasses,
} from "@/domains/business/components/page-workspace-edit-control";
import { useTranslations } from "next-intl";
import type { BusinessPublic } from "@/domains/business/schemas";
import type { BusinessBasicsDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { BusinessProfileRatingStat } from "@/domains/business/components/business-profile-rating-stat";

export type BusinessProfileBannerProps = {
  banner: string | null;
  editable?: boolean;
  onEditBrand?: () => void;
  editLabel?: string;
};

export function BusinessProfileBanner({
  banner,
  editable = false,
  onEditBrand,
  editLabel,
}: BusinessProfileBannerProps) {
  const content = (
    <>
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
      {editable ? (
        <PageWorkspaceEditBadge
          label={editLabel}
          size="md"
          placement="corner"
          className="right-4 top-4"
        />
      ) : null}
    </>
  );

  if (editable && onEditBrand) {
    return (
      <button
        type="button"
        onClick={onEditBrand}
        className="group relative block h-48 w-full cursor-pointer text-left sm:h-64"
        aria-label={editLabel}
      >
        {content}
      </button>
    );
  }

  return <div className="relative h-48 sm:h-64">{content}</div>;
}

export type BusinessProfileCardProps = {
  business: BusinessPublic;
  slug: string;
  onFollow: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onMessage: () => void;
  onMore: () => void;
  editable?: boolean;
  basicsDraft?: BusinessBasicsDraft;
  onEditBasics?: () => void;
  logoUrl?: string | null;
  onEditBrand?: () => void;
  editLabel?: string;
};

export function BusinessProfileCard({
  business,
  slug,
  onFollow,
  isFavorite,
  onToggleFavorite,
  onMessage,
  onMore,
  editable = false,
  basicsDraft,
  onEditBasics,
  logoUrl,
  onEditBrand,
  editLabel,
}: BusinessProfileCardProps) {
  const t = useTranslations("business");

  const name = editable && basicsDraft ? basicsDraft.name : business.name;
  const category =
    editable && basicsDraft ? basicsDraft.category : business.category;
  const description =
    editable && basicsDraft ? basicsDraft.description : business.description;
  const address =
    editable && basicsDraft ? basicsDraft.address : business.address;
  const avatarLogo = logoUrl !== undefined ? logoUrl : business.logo;

  return (
    <div
      className={cn(
        "business-card relative mb-8 overflow-hidden p-6 sm:px-10 sm:py-8",
        editableWorkspaceShellClasses(editable),
      )}
    >
      {editable && onEditBasics ? (
        <PageWorkspaceEditButton
          label={editLabel}
          size="md"
          onClick={onEditBasics}
          aria-label={editLabel}
        />
      ) : null}

      <div className="flex flex-col items-start gap-8 md:flex-row">
        <ProfileAvatar
          business={business}
          logo={avatarLogo}
          editable={editable}
          onEditBrand={onEditBrand}
          editLabel={editLabel}
        />
        <div className="min-w-0 flex-grow space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-1">
              <h1 className="text-3xl font-bold tracking-tight text-brand-text">
                {name}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-brand-muted">
                <span>@{business.slug}</span>
                <span aria-hidden>&bull;</span>
                <span className="text-brand-accent">{category}</span>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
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
            {description}
          </p>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 text-xs font-semibold text-brand-muted">
              <MapPin className="h-4 w-4 shrink-0" />
              {address}
            </div>
            <BusinessProfileRatingStat businessId={business.id} slug={slug} />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileAvatar({
  business,
  logo,
  editable,
  onEditBrand,
  editLabel,
}: {
  business: BusinessPublic;
  logo: string | null;
  editable?: boolean;
  onEditBrand?: () => void;
  editLabel?: string;
}) {
  const avatar = (
    <div
      className={cn(
        "relative z-10 h-32 w-32 overflow-hidden rounded-3xl border-4 border-white bg-white shadow-sm",
        editable && "group/avatar",
      )}
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logo}
          alt={business.name}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-neutral-100 text-3xl font-bold text-brand-muted">
          {business.name.charAt(0)}
        </div>
      )}
      {editable ? (
        <PageWorkspaceEditBadge
          label={editLabel}
          placement="corner"
          className="right-1.5 top-1.5"
        />
      ) : null}
    </div>
  );

  if (editable && onEditBrand) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onEditBrand();
        }}
        className="relative z-10 shrink-0 cursor-pointer"
        aria-label={editLabel}
      >
        {avatar}
      </button>
    );
  }

  return <div className="relative z-10 shrink-0">{avatar}</div>;
}
