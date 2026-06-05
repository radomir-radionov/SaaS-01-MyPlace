"use client";

import { MapPin, MessageSquare, Share2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import {
  PageWorkspaceEditBadge,
  PageWorkspaceEditButton,
  editableWorkspaceShellClasses,
} from "@/domains/business/components/page-workspace-edit-control";
import { useTranslations } from "next-intl";
import type { BusinessPublic } from "@/domains/business/schemas";
import type { BusinessBasicsDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { BusinessProfileFollowersStat } from "@/domains/business/components/business-profile-followers-stat";
import { BusinessProfileRatingStat } from "@/domains/business/components/business-profile-rating-stat";
import { getBusinessCategoryIconClassName } from "@/domains/business/business-category-icons";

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
        <Image
          src={banner}
          alt=""
          aria-hidden
          referrerPolicy="no-referrer"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      ) : (
        <div className="app-soft-gradient h-full w-full" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/25 to-transparent" />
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
  isFollowing?: boolean;
  isFollowPending?: boolean;
  followersCount?: number;
  isFollowersCountPending?: boolean;
  onMessage: () => void;
  onShare: () => void;
  /** When false, hide the message control (role-gated). */
  showMessage?: boolean;
  /** When false, hide follow (guests and other roles without follow access). */
  showFollow?: boolean;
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
  isFollowing = false,
  isFollowPending = false,
  followersCount,
  isFollowersCountPending = false,
  onMessage,
  onShare,
  showMessage = true,
  showFollow = true,
  editable = false,
  basicsDraft,
  onEditBasics,
  logoUrl,
  onEditBrand,
  editLabel,
}: BusinessProfileCardProps) {
  const DESCRIPTION_PREVIEW_LIMIT = 170;
  const t = useTranslations("business");
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  const name = editable && basicsDraft ? basicsDraft.name : business.name;
  const category =
    editable && basicsDraft ? basicsDraft.category : business.category;
  const descriptionSource =
    editable && basicsDraft ? basicsDraft.description : business.description;
  const description = descriptionSource.trim();
  const hasLongDescription = description.length > DESCRIPTION_PREVIEW_LIMIT;
  const [prevDescription, setPrevDescription] = useState(description);

  if (description !== prevDescription) {
    setPrevDescription(description);
    setIsDescriptionExpanded(false);
  }

  const descriptionText =
    isDescriptionExpanded || !hasLongDescription
      ? description
      : `${description.slice(0, DESCRIPTION_PREVIEW_LIMIT).trimEnd()}...`;
  const address =
    editable && basicsDraft ? basicsDraft.address : business.address;
  const addressLabel = address?.trim() || null;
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
                <span className={cn("font-semibold", getBusinessCategoryIconClassName(category))}>
                  {category}
                </span>
                <span aria-hidden>&bull;</span>
                <BusinessProfileRatingStat
                  businessId={business.id}
                  slug={slug}
                />
                <BusinessProfileFollowersStat
                  businessId={business.id}
                  count={followersCount}
                  isPending={isFollowersCountPending}
                />
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {showFollow ? (
                <button
                  type="button"
                  onClick={onFollow}
                  disabled={isFollowPending}
                  className={cn(
                    "business-btn-primary rounded-full",
                    isFollowing &&
                      "brand-following-pill !border-white/20 shadow-[var(--shadow-logo)] hover:!brightness-[1.03]",
                  )}
                  aria-pressed={isFollowing}
                  aria-busy={isFollowPending}
                >
                  {isFollowing ? t("profile.following") : t("profile.follow")}
                </button>
              ) : null}
              <button
                type="button"
                onClick={onShare}
                className="business-btn-secondary flex shrink-0 items-center gap-2 !px-4 !py-2"
              >
                <Share2 className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">{t("share")}</span>
              </button>
              {showMessage ? (
                <button
                  type="button"
                  onClick={onMessage}
                  className="business-btn-secondary flex h-10 w-10 items-center justify-center !p-0"
                  aria-label={t("profile.message")}
                >
                  <MessageSquare className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>

          <p className="max-w-2xl text-sm leading-relaxed text-brand-text/80">
            {descriptionText}{" "}
            {hasLongDescription ? (
              <button
                type="button"
                className="inline h-auto px-0 text-sm font-medium text-primary transition-colors hover:text-primary/80"
                onClick={() => setIsDescriptionExpanded((current) => !current)}
              >
                {isDescriptionExpanded
                  ? t("profile.showLess")
                  : t("profile.showMore")}
              </button>
            ) : null}
          </p>

          {addressLabel ? (
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 text-xs font-semibold text-brand-text/75">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden />
                {addressLabel}
              </div>
            </div>
          ) : null}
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
