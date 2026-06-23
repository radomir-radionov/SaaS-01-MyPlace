"use client";

import { MapPin, MessageSquare, Share2, UserCheck, UserPlus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import {
  BusinessBannerImage,
  BusinessLogoAvatar,
} from "@/domains/business/components/business-brand-image";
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
  onEditBanner?: () => void;
  editLabel?: string;
};

export function BusinessProfileBanner({
  banner,
  editable = false,
  onEditBanner,
  editLabel,
}: BusinessProfileBannerProps) {
  const content = (
    <>
      {banner ? (
        <BusinessBannerImage src={banner} />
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

  if (editable && onEditBanner) {
    return (
      <button
        type="button"
        onClick={onEditBanner}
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
      : `${description.slice(0, DESCRIPTION_PREVIEW_LIMIT).trimEnd()}…`;
  const address =
    editable && basicsDraft ? basicsDraft.address : business.address;
  const addressLabel = address?.trim() || null;
  const avatarLogo = logoUrl !== undefined ? logoUrl : business.logo;

  const stopCardEdit = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
  };

  const profileIconButtonClass = (fullWidth = false) =>
    cn(
      "flex h-10 items-center justify-center !p-0",
      fullWidth ? "w-full" : "w-10 shrink-0",
    );

  const profileFollowButton = showFollow ? (
    <button
      type="button"
      onClick={(e) => {
        stopCardEdit(e);
        onFollow();
      }}
      disabled={isFollowPending}
      className={cn(
        profileIconButtonClass(),
        isFollowing
          ? "brand-following-pill rounded-full !border-white/20 text-white shadow-[var(--shadow-logo)] hover:!brightness-[1.03]"
          : "business-btn-secondary rounded-lg",
      )}
      aria-pressed={isFollowing}
      aria-busy={isFollowPending}
      aria-label={isFollowing ? t("profile.following") : t("profile.follow")}
    >
      {isFollowing ? (
        <UserCheck className="h-4 w-4" aria-hidden />
      ) : (
        <UserPlus className="h-4 w-4" aria-hidden />
      )}
    </button>
  ) : null;

  const profileShareButton = (
    <button
      type="button"
      onClick={(e) => {
        stopCardEdit(e);
        onShare();
      }}
      className={cn(
        "business-btn-secondary rounded-lg",
        profileIconButtonClass(),
      )}
      aria-label={t("share")}
    >
      <Share2 className="h-4 w-4" aria-hidden />
    </button>
  );

  const profileMessageButton = (compact = false) =>
    showMessage ? (
      <button
        type="button"
        onClick={(e) => {
          stopCardEdit(e);
          onMessage();
        }}
        className={cn(
          "business-btn-secondary flex h-10 items-center justify-center gap-2 rounded-lg",
          compact
            ? "min-w-[8.75rem] self-start px-4 py-2 text-sm font-semibold max-[648px]:w-full max-[648px]:min-w-0 max-[648px]:self-stretch sm:px-6"
            : "shrink-0 !px-4 !py-2",
        )}
      >
        <MessageSquare className="h-4 w-4 shrink-0" aria-hidden />
        <span>{t("profile.message")}</span>
      </button>
    ) : null;

  const profileCornerActions = (
    <div className="flex shrink-0 items-center gap-2">
      {profileShareButton}
      {profileFollowButton}
    </div>
  );

  const profileTitleActions = (
    <div className="flex shrink-0 items-center gap-2 min-[649px]:ml-auto">
      {profileShareButton}
      {profileFollowButton}
    </div>
  );

  const profileActions = (
    <div className="flex items-center gap-2">
      {profileShareButton}
      {profileMessageButton()}
      {profileFollowButton}
    </div>
  );

  const profileSlugCategoryRow = (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-brand-muted">
      <span>@{business.slug}</span>
      <span aria-hidden>&bull;</span>
      <span
        className={cn(
          "font-semibold",
          getBusinessCategoryIconClassName(category),
        )}
      >
        {category}
      </span>
    </div>
  );

  const profileStatsRow = (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-brand-muted">
      <BusinessProfileRatingStat businessId={business.id} slug={slug} />
      <BusinessProfileFollowersStat
        businessId={business.id}
        count={followersCount}
        isPending={isFollowersCountPending}
      />
    </div>
  );

  const profileDescription = (
    <p className="max-w-2xl text-sm leading-relaxed text-brand-text/80">
      {descriptionText}{" "}
      {hasLongDescription ? (
        <button
          type="button"
          className="inline h-auto px-0 text-sm font-medium text-primary transition-colors hover:text-primary/80"
          onClick={(e) => {
            stopCardEdit(e);
            setIsDescriptionExpanded((current) => !current);
          }}
        >
          {isDescriptionExpanded ? t("profile.showLess") : t("profile.showMore")}
        </button>
      ) : null}
    </p>
  );

  const profileAddress = addressLabel ? (
    <div className="flex min-w-0 flex-1 items-center gap-1.5 text-xs font-semibold text-brand-text/75">
      <MapPin className="h-4 w-4 shrink-0" aria-hidden />
      {addressLabel}
    </div>
  ) : null;

  const avatarProps = {
    business,
    logo: avatarLogo,
  };

  function handleCardEdit() {
    onEditBasics?.();
  }

  function handleCardEditKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleCardEdit();
    }
  }

  return (
    <div
      className={cn(
        "business-card relative mb-6 overflow-hidden p-4 min-[375px]:p-5 md:mb-8 md:p-5 xl:px-6 xl:py-5",
        editableWorkspaceShellClasses(editable),
      )}
      onClick={editable && onEditBasics ? handleCardEdit : undefined}
      onKeyDown={editable && onEditBasics ? handleCardEditKeyDown : undefined}
      role={editable && onEditBasics ? "button" : undefined}
      tabIndex={editable && onEditBasics ? 0 : undefined}
      aria-label={editable && onEditBasics ? editLabel : undefined}
    >
      {editable && onEditBasics ? (
        <PageWorkspaceEditButton
          label={editLabel}
          size="md"
          placement="corner-bottom"
          stopPropagation
          onClick={onEditBasics}
          aria-label={editLabel}
        />
      ) : null}

      {/* Narrow mobile (≤648px) — photo on top, content below */}
      <div className="hidden max-[648px]:flex flex-col">
        <div className="mb-4 flex items-start justify-between gap-3">
          <ProfileAvatar {...avatarProps} />
          {profileCornerActions}
        </div>
        <div className="min-w-0 space-y-2">
          <h1 className="text-balance text-xl font-bold tracking-tight text-brand-text min-[375px]:text-2xl">
            {name}
          </h1>
          <div className="space-y-1">
            {profileSlugCategoryRow}
            {profileStatsRow}
          </div>
          {description ? profileDescription : null}
          {profileAddress ? <div className="pt-1">{profileAddress}</div> : null}
          {showMessage ? (
            <div className="pt-2">{profileMessageButton(true)}</div>
          ) : null}
        </div>
      </div>

      {/* Tablet (649px–xl) — photo left, content right */}
      <div className="hidden min-[649px]:grid min-[649px]:grid-cols-[auto_minmax(0,1fr)] min-[649px]:items-start min-[649px]:gap-x-6 xl:hidden">
        <ProfileAvatar
          {...avatarProps}
          className="col-start-1 row-start-1 self-start"
        />
        <div className="col-start-2 row-start-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <h1 className="min-w-0 text-balance text-2xl font-bold tracking-tight text-brand-text lg:text-3xl">
              {name}
            </h1>
            {profileTitleActions}
          </div>
          <div className="space-y-1">
            {profileSlugCategoryRow}
            {profileStatsRow}
          </div>
          {description ? profileDescription : null}
          {profileAddress ? <div className="pt-2">{profileAddress}</div> : null}
          {showMessage ? (
            <div className="pt-1">{profileMessageButton(true)}</div>
          ) : null}
        </div>
      </div>

      {/* Desktop — actions beside title */}
      <div className="hidden items-start gap-5 xl:flex">
        <ProfileAvatar {...avatarProps} />
        <div className="min-w-0 flex-grow space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-0.5">
              <h1 className="text-balance text-2xl font-bold tracking-tight text-brand-text 2xl:text-3xl">
                {name}
              </h1>
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-brand-muted 2xl:text-sm">
                <span>@{business.slug}</span>
                <span aria-hidden>&bull;</span>
                <span
                  className={cn(
                    "font-semibold",
                    getBusinessCategoryIconClassName(category),
                  )}
                >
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
            {profileActions}
          </div>
          {description ? profileDescription : null}
          {profileAddress ? (
            <div className="flex flex-wrap items-center gap-4 pt-1">
              {profileAddress}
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
  className,
}: {
  business: BusinessPublic;
  logo: string | null;
  className?: string;
}) {
  return (
    <div className={cn("relative z-10 shrink-0", className)}>
      <div className="relative z-10 h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-sm min-[375px]:h-24 min-[375px]:w-24 md:h-28 md:w-28 md:rounded-3xl xl:h-28 xl:w-28">
        {logo ? (
          <BusinessLogoAvatar
            src={logo}
            name={business.name}
            alt={business.name}
            initialClassName="text-3xl"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted text-3xl font-bold text-brand-muted">
            {business.name.charAt(0)}
          </div>
        )}
      </div>
    </div>
  );
}
