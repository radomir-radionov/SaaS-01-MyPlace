"use client";

import { MapPin, Share2 } from "lucide-react";
import { useMemo, useState } from "react";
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
import type {
  BusinessBasicsDraft,
  BusinessContactDraft,
} from "@/domains/business/hooks/use-dashboard-page-business-draft";
import { BusinessDisplayName } from "@/domains/business/components/business-display-name";
import { useBusinessCategoryLabel } from "@/domains/business/hooks/use-business-category-label";
import { getBusinessCategoryIconClassName } from "@/domains/business/business-category-icons";
import {
  DESCRIPTION_PREVIEW_LIMIT,
  trimDisplayDescription,
} from "@/domains/business/lib/trim-display-description";
import { buildBusinessContactLinks } from "@/domains/business/components/business-contact-links";
import { BusinessConnectLinks } from "@/domains/business/components/business-connect-link-items";
import { BusinessContactOptionsDialog } from "@/domains/business/components/business-contact-options-dialog";
import { Button } from "@/shared/components/ui/button";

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
          pulse="hover"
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
  onShare: () => void;
  /** When false, only `extraActions` are shown (e.g. workspace Copy / View live). */
  showShare?: boolean;
  extraActions?: React.ReactNode;
  editable?: boolean;
  basicsDraft?: BusinessBasicsDraft;
  visitDraft?: BusinessContactDraft;
  onEditBasics?: () => void;
  logoUrl?: string | null;
  editLabel?: string;
};

export function BusinessProfileCard({
  business,
  slug,
  onShare,
  showShare = true,
  extraActions,
  editable = false,
  basicsDraft,
  visitDraft,
  onEditBasics,
  logoUrl,
  editLabel,
}: BusinessProfileCardProps) {
  const t = useTranslations("business");
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  const connectLinks = useMemo(
    () =>
      buildBusinessContactLinks(business, {
        instagram: t("instagram"),
        telegram: t("telegram"),
        email: t("email"),
        phone: t("phone"),
      }),
    [business, t],
  );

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
    editable && visitDraft
      ? visitDraft.address
      : business.address;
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

  const profileActions =
    showShare || extraActions ? (
      <div
        className="flex shrink-0 flex-wrap items-center gap-2"
        onClick={stopCardEdit}
        onKeyDown={stopCardEdit}
      >
        {showShare ? profileShareButton : null}
        {extraActions}
      </div>
    ) : null;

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
    <div className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-brand-text/75">
      <MapPin className="h-4 w-4 shrink-0" aria-hidden />
      <span className="truncate">{addressLabel}</span>
    </div>
  ) : null;

  const profileConnect = (contentClassName?: string) =>
    editable ? (
      <div onClick={stopCardEdit} onKeyDown={stopCardEdit}>
        <BusinessConnectLinks
          links={connectLinks}
          editable
          className="pt-1"
          contentClassName={contentClassName}
        />
      </div>
    ) : (
      <div className={cn("flex pt-1", contentClassName)}>
        <Button
          type="button"
          className="h-10 min-w-[9.5rem] rounded-lg px-7 text-sm font-semibold"
          onClick={(e) => {
            stopCardEdit(e);
            setContactOpen(true);
          }}
        >
          {t("catalogue.detail.contactSeller")}
        </Button>
      </div>
    );

  const profileTitleBlock = (headingClassName?: string) => (
    <>
      <h1
        className={cn(
          "text-balance font-bold tracking-tight text-brand-text",
          headingClassName ??
            "text-xl min-[375px]:text-2xl min-[649px]:text-2xl lg:text-3xl",
        )}
      >
        <BusinessDisplayName name={name} slug={slug} />
      </h1>
      {profileSlugCategoryRow}
    </>
  );

  const profileTitleRow = (options?: {
    titleSpacing?: string;
    headingClassName?: string;
  }) => (
    <div className="flex min-w-0 items-start justify-between gap-3">
      <div className={cn("min-w-0 flex-1", options?.titleSpacing)}>
        {profileTitleBlock(options?.headingClassName)}
      </div>
      {profileActions ? (
        <div className="shrink-0 self-start">{profileActions}</div>
      ) : null}
    </div>
  );

  const profileDetails = (options?: {
    titleSpacing?: string;
    headingClassName?: string;
  }) => (
    <div className={cn("min-w-0 flex-1 space-y-2", options?.titleSpacing)}>
      {profileTitleRow(options)}
      {description ? profileDescription : null}
      {profileAddress}
      {profileConnect()}
    </div>
  );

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
          pulse="hover"
          onClick={onEditBasics}
          aria-label={editLabel}
          className="min-[679px]:top-auto min-[679px]:bottom-3 sm:min-[679px]:bottom-4"
        />
      ) : null}

      <div className="hidden flex-col gap-4 max-[678px]:flex xl:hidden">
        <ProfileAvatar
          {...avatarProps}
          className="mx-auto"
          size={PROFILE_AVATAR_SIZE_PX}
        />
        <div className="min-w-0 space-y-2">
          <h1 className="text-balance text-center text-xl font-bold tracking-tight text-brand-text min-[375px]:text-2xl">
            <BusinessDisplayName name={name} slug={slug} />
          </h1>
          <div className="flex justify-center">{profileSlugCategoryRow}</div>
          {description ? profileDescription : null}
          {profileAddress ? (
            <div className="flex justify-center">{profileAddress}</div>
          ) : null}
          {profileConnect("justify-center")}
          {profileActions ? (
            <div className="flex justify-center pt-2">{profileActions}</div>
          ) : null}
        </div>
      </div>

      {/* 679px–1279px */}
      <div className="hidden flex-col gap-3 min-[679px]:flex xl:hidden">
        <div className="flex items-start gap-4">
          <ProfileAvatar
            {...avatarProps}
            className="shrink-0"
            size={PROFILE_AVATAR_SIZE_PX}
          />
          {profileDetails()}
        </div>
      </div>

      {/* Desktop xl+ */}
      <div className="hidden items-start gap-8 xl:flex">
        <ProfileAvatar {...avatarProps} size={PROFILE_AVATAR_SIZE_PX} />
        <div className="min-w-0 flex-grow">
          {profileDetails({
            headingClassName: "text-2xl 2xl:text-3xl",
          })}
        </div>
      </div>

      {editable ? null : (
        <BusinessContactOptionsDialog
          open={contactOpen}
          onOpenChange={setContactOpen}
          slug={slug}
          businessName={name}
          business={business}
        />
      )}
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
