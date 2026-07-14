"use client";

import { MapPin, MessageSquare, Share2, UserCheck, UserPlus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import {
  BusinessBannerImage,
  BusinessLogoAvatar,
} from "@/domains/business/components/business-brand-image";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  PageWorkspaceEditButton,
  editableWorkspaceBannerMediaClasses,
  editableWorkspaceBannerOverlayClasses,
  editableWorkspaceBannerShellClasses,
  editableWorkspaceShellClasses,
} from "@/domains/business/components/page-workspace-edit-control";
import { useTranslations } from "next-intl";
import type { BusinessPublic } from "@/domains/business/schemas";
import type { BusinessBasicsDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { BusinessDisplayName } from "@/domains/business/components/business-display-name";
import { useBusinessCategoryLabel } from "@/domains/business/hooks/use-business-category-label";
import { BusinessProfileFollowersStat } from "@/domains/business/components/business-profile-followers-stat";
import { BusinessProfileRatingStat } from "@/domains/business/components/business-profile-rating-stat";
import { getBusinessCategoryIconClassName } from "@/domains/business/business-category-icons";
import {
  DESCRIPTION_PREVIEW_LIMIT,
  trimDisplayDescription,
} from "@/domains/business/lib/trim-display-description";

export const PROFILE_AVATAR_SIZE_PX = 160;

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
    </>
  );

  if (editable && onEditBanner) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={onEditBanner}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onEditBanner();
          }
        }}
        className={cn(
          "relative -mx-px -mt-px h-48 w-[calc(100%+2px)] sm:h-64",
          editableWorkspaceBannerShellClasses(true),
        )}
        aria-label={editLabel}
      >
        <div className={editableWorkspaceBannerMediaClasses()}>{content}</div>
        <div
          className={editableWorkspaceBannerOverlayClasses()}
          aria-hidden
        />
        <PageWorkspaceEditButton
          label={editLabel}
          size="md"
          placement="corner"
          stopPropagation
          className="right-4 top-4 z-30"
          onClick={onEditBanner}
          aria-label={editLabel}
        />
      </div>
    );
  }

  return <div className="relative h-40 min-[375px]:h-48 sm:h-64">{content}</div>;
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
  extraActions?: React.ReactNode;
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
  extraActions,
  editable = false,
  basicsDraft,
  onEditBasics,
  logoUrl,
  editLabel,
}: BusinessProfileCardProps) {
  const t = useTranslations("business");
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  const name = editable && basicsDraft ? basicsDraft.name : business.name;
  const category =
    editable && basicsDraft ? basicsDraft.category : business.category;
  const categoryLabel = useBusinessCategoryLabel(category);
  const descriptionSource =
    editable && basicsDraft ? basicsDraft.description : business.description;
  const description = trimDisplayDescription(descriptionSource);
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
        data-cy="profile-message-btn"
      >
        <MessageSquare className="h-4 w-4 shrink-0" aria-hidden />
        <span>{t("profile.message")}</span>
      </button>
    ) : null;

  const profileActions = (
    <div className="flex flex-wrap items-center gap-2">
      {profileShareButton}
      {profileMessageButton()}
      {profileFollowButton}
      {extraActions}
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
        {categoryLabel}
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
        "business-card relative mb-6 overflow-visible p-4 min-[375px]:p-5 md:mb-8 md:p-5 xl:overflow-hidden xl:px-6 xl:py-5",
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
          placement="corner"
          stopPropagation
          onClick={onEditBasics}
          aria-label={editLabel}
          className="min-[679px]:top-auto min-[679px]:bottom-3 sm:min-[679px]:bottom-4"
        />
      ) : null}

      {/* ≤678px — photo on top, info below, actions bottom-center */}
      <div className="hidden flex-col gap-4 max-[678px]:flex xl:hidden">
        <ProfileAvatar
          {...avatarProps}
          className="mx-auto"
          size={PROFILE_AVATAR_SIZE_PX}
        />
        <div className="min-w-0 space-y-2">
          <h1 className="text-balance text-xl font-bold tracking-tight text-brand-text min-[375px]:text-2xl">
            <BusinessDisplayName name={name} slug={slug} />
          </h1>
          {profileSlugCategoryRow}
          {profileStatsRow}
          {description ? profileDescription : null}
          {profileAddress}
        </div>
        <div className="flex justify-center pt-1">{profileActions}</div>
      </div>

      {/* 679px–1280px — photo top-left, info top-right, actions bottom-center */}
      <div className="hidden flex-col gap-4 min-[679px]:flex xl:hidden">
        <div className="flex items-start gap-4">
          <ProfileAvatar
            {...avatarProps}
            className="shrink-0"
            size={PROFILE_AVATAR_SIZE_PX}
          />
          <div className="min-w-0 flex-1 space-y-2">
            <h1 className="text-balance text-xl font-bold tracking-tight text-brand-text min-[375px]:text-2xl min-[649px]:text-2xl lg:text-3xl">
              <BusinessDisplayName name={name} slug={slug} />
            </h1>
            {profileSlugCategoryRow}
            {profileStatsRow}
            {description ? profileDescription : null}
            {profileAddress}
          </div>
        </div>
        <div className="flex justify-center pt-1">{profileActions}</div>
      </div>

      {/* Desktop xl+ — photo left, content right */}
      <div className="hidden items-start gap-8 xl:flex">
        <ProfileAvatar {...avatarProps} size={PROFILE_AVATAR_SIZE_PX} />
        <div className="min-w-0 flex-grow space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-0.5">
              <h1 className="text-balance text-2xl font-bold tracking-tight text-brand-text 2xl:text-3xl">
                <BusinessDisplayName name={name} slug={slug} />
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
                  {categoryLabel}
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

function profileAvatarShellClass() {
  return cn(
    "relative z-10 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-sm md:rounded-3xl",
  );
}

function ProfileAvatar({
  business,
  logo,
  className,
  size = PROFILE_AVATAR_SIZE_PX,
}: {
  business: BusinessPublic;
  logo: string | null;
  className?: string;
  size?: number;
}) {
  const avatarSizeStyle = {
    width: size,
    height: size,
    minWidth: size,
    minHeight: size,
  };

  return (
    <div className={cn("relative z-10 shrink-0", className)}>
      <div
        className={profileAvatarShellClass()}
        style={avatarSizeStyle}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        {logo ? (
          <BusinessLogoAvatar
            src={logo}
            name={business.name}
            alt={business.name}
            className="size-full object-cover"
          />
        ) : (
          <CatalogMediaPlaceholder variant="business" />
        )}
      </div>
    </div>
  );
}
