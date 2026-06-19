"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  Clock,
  Globe,
  Images,
  Mail,
  MapPin,
  Phone,
  type LucideIcon,
} from "lucide-react";
import {
  PageWorkspaceEditBadge,
  editableWorkspaceShellClasses,
} from "@/domains/business/components/page-workspace-edit-control";
import { useTranslations } from "next-intl";
import type { BusinessPublic, Product, Service } from "@/domains/business/schemas";
import type { BusinessContactLink } from "@/domains/business/components/business-contact-links";
import {
  isOpeningHoursRowToday,
  resolveLocationExperienceData,
  resolveOpeningHoursStatus,
} from "@/domains/business/components/business-location-experience-utils";
import { BusinessGalleryDialog } from "@/domains/business/components/business-gallery-dialog";
import { BusinessMapPreview } from "@/domains/business/components/business-map-preview";
import { cn } from "@/shared/lib/utils";
import {
  socialBrandHoverClass,
  SocialBrandIcon,
  type SocialBrand,
} from "@/domains/business/components/social-brand-icons";

export type BusinessLocationExperienceSectionProps = {
  business: BusinessPublic;
  slug: string;
  services?: Service[];
  products?: Product[];
  editable?: boolean;
  onEditContact?: () => void;
  onEditPortfolio?: () => void;
  editLabel?: string;
};

const LOCATION_CARD_CLASS = cn(
  "business-card flex h-full min-w-0 flex-col p-5 md:max-[1219px]:w-full",
  "min-[1220px]:col-span-1",
);

const LOCATION_TABLET_ROW =
  "md:max-[1219px]:flex-row md:max-[1219px]:items-start md:max-[1219px]:gap-4";

const LOCATION_DETAILS_COLUMN =
  "md:max-[1219px]:min-w-0 md:max-[1219px]:flex-1 md:max-[1219px]:border-l md:max-[1219px]:border-brand-border md:max-[1219px]:pl-4";

function ExperienceEmptyState({
  icon: Icon,
  message,
}: {
  icon: LucideIcon;
  message: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 text-center">
      <div className="rounded-lg bg-neutral-100 p-2">
        <Icon className="size-4 text-brand-muted" strokeWidth={2} aria-hidden />
      </div>
      <p className="text-sm text-brand-muted">{message}</p>
    </div>
  );
}

function ConnectLinkIcon({
  brand,
  href,
}: {
  brand: SocialBrand | null;
  href: string;
}) {
  if (brand) {
    return <SocialBrandIcon brand={brand} className="size-3.5" />;
  }
  if (href.startsWith("tel:")) {
    return (
      <Phone className="size-3.5 shrink-0 text-brand-muted" strokeWidth={2} aria-hidden />
    );
  }
  if (href.startsWith("mailto:")) {
    return (
      <Mail className="size-3.5 shrink-0 text-brand-muted" strokeWidth={2} aria-hidden />
    );
  }
  return (
    <Globe className="size-3.5 shrink-0 text-brand-muted" strokeWidth={2} aria-hidden />
  );
}

export function BusinessLocationExperienceSection({
  business,
  slug,
  services = [],
  products = [],
  editable = false,
  onEditContact,
  onEditPortfolio,
  editLabel,
}: BusinessLocationExperienceSectionProps) {
  const t = useTranslations("business");
  const tLoc = useTranslations("business.locationExperience");
  const [galleryOpen, setGalleryOpen] = useState(false);

  const data = useMemo(
    () =>
      resolveLocationExperienceData(business, slug, {
        services,
        products,
        contactLabels: {
          instagram: t("instagram"),
          telegram: t("telegram"),
          email: t("email"),
        },
        hoursFallbackLabel: tLoc("hoursFallbackLabel"),
      }),
    [business, slug, services, products, t, tLoc],
  );

  const {
    address,
    areaLabel,
    mapCenter,
    directionsUrl,
    openingHours,
    connectLinks,
    galleryImages,
  } = data ?? {
    address: business.address?.trim() || null,
    areaLabel: null,
    mapCenter: null,
    directionsUrl: null,
    openingHours: [],
    connectLinks: [],
    galleryImages: [],
  };

  const hasAddress = Boolean(address);
  const showHours = openingHours.length > 0;
  const openingHoursStatus = useMemo(
    () => (showHours ? resolveOpeningHoursStatus(openingHours) : null),
    [openingHours, showHours],
  );
  const showConnect = connectLinks.length > 0;
  const locationEmptyMessage = tLoc("locationNotProvided");
  const portfolioEmptyMessage = tLoc("portfolioNotProvided");

  const portfolioCardClass = cn(
    "business-card flex h-full min-w-0 flex-col p-5 min-[1220px]:col-span-2",
    galleryImages.length > 0 ? "justify-between" : "min-h-64",
  );

  return (
    <section className="mb-8 grid grid-cols-1 gap-6 min-[1220px]:grid-cols-3 min-[1220px]:items-stretch">
      <LocationSideCard
        editable={editable}
        onEditContact={onEditContact}
        editLabel={editLabel}
      >
        <div className={cn("flex flex-1 flex-col gap-6", LOCATION_TABLET_ROW)}>
          <div className="min-w-0 md:max-[1219px]:flex-[1.35]">
            <h2 className="business-section-label mb-3">{tLoc("locationTitle")}</h2>
            {hasAddress ? (
              <>
                <div className="mb-4 flex items-start gap-3">
                  <div className="rounded-lg bg-neutral-100 p-2">
                    <MapPin className="size-4 text-brand-muted" aria-hidden />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold leading-tight text-brand-text">
                      {address}
                    </p>
                    {areaLabel ? (
                      <p className="text-[10px] uppercase tracking-wider text-brand-muted">
                        {areaLabel}
                      </p>
                    ) : null}
                  </div>
                </div>
                <BusinessMapPreview
                  address={address!}
                  mapCenter={mapCenter}
                  directionsUrl={directionsUrl}
                  disableDirectionsLink={editable}
                />
              </>
            ) : (
              <div className="flex min-h-28 items-center justify-center">
                <ExperienceEmptyState
                  icon={MapPin}
                  message={locationEmptyMessage}
                />
              </div>
            )}
          </div>

          {showHours || showConnect ? (
            <div className={cn("flex flex-col gap-6", LOCATION_DETAILS_COLUMN)}>
              {showHours ? (
                <div className="border-t border-brand-border pt-6 md:max-[1219px]:border-t-0 md:max-[1219px]:pt-0">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="business-section-label">
                      {tLoc("openingHoursTitle")}
                    </h2>
                    {openingHoursStatus ? (
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                          openingHoursStatus === "open"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-neutral-100 text-brand-text",
                        )}
                      >
                        {openingHoursStatus === "open"
                          ? tLoc("openNow")
                          : tLoc("closedNow")}
                      </span>
                    ) : null}
                  </div>
                  <div className="space-y-2.5">
                    {openingHours.map((row) => {
                      const isToday = isOpeningHoursRowToday(row);
                      const hoursText =
                        row.hours.toLowerCase() === "closed"
                          ? tLoc("closed")
                          : row.hours;
                      return (
                        <div
                          key={`${row.label}-${row.hours}`}
                          className="flex items-center gap-4 text-xs"
                        >
                          <span
                            className={cn(
                              "flex min-w-[5.75rem] shrink-0 items-center gap-1.5",
                              isToday
                                ? "font-bold text-brand-text"
                                : "text-brand-muted",
                            )}
                          >
                            {isToday ? (
                              <Clock className="size-3 shrink-0" aria-hidden />
                            ) : null}
                            {row.label}
                          </span>
                          <span
                            className={cn(
                              "shrink-0 tabular-nums",
                              isToday
                                ? "font-bold text-brand-text"
                                : "text-brand-muted",
                            )}
                          >
                            {hoursText}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {showConnect ? (
                <div
                  className={cn(
                    "border-t border-brand-border pt-6 md:max-[1219px]:pt-4",
                  )}
                >
                  <h2 className="business-section-label mb-3">
                    {tLoc("connectTitle")}
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {connectLinks.map((link) => {
                    const isPhone = link.href.startsWith("tel:");
                    const isEmail = link.href.startsWith("mailto:");
                    const opensExternally =
                      link.href.startsWith("http") && !isPhone && !isEmail;
                    const className = cn(
                      "business-contact-link-compact",
                      socialBrandHoverClass(link.brand),
                    );
                    if (editable) {
                      return (
                        <span
                          key={`${link.href}-${link.label}`}
                          className={className}
                          aria-hidden
                        >
                          <ConnectLinkIcon brand={link.brand} href={link.href} />
                        </span>
                      );
                    }
                    return (
                      <a
                        key={`${link.href}-${link.label}`}
                        href={link.href}
                        target={opensExternally ? "_blank" : undefined}
                        rel={
                          opensExternally ? "noopener noreferrer" : undefined
                        }
                        className={className}
                        aria-label={link.label}
                      >
                        <ConnectLinkIcon brand={link.brand} href={link.href} />
                      </a>
                    );
                  })}
                </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </LocationSideCard>

      <EditableSectionCard
        editable={editable}
        onEdit={onEditPortfolio}
        editLabel={editLabel}
        className={portfolioCardClass}
      >
        {galleryImages.length > 0 ? (
          <>
            <div>
              <h2 className="business-section-label mb-4">{tLoc("galleryTitle")}</h2>
              <div className="grid grid-cols-3 gap-3">
                {galleryImages.map((url, index) => (
                  <button
                    key={`${url}-${index}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setGalleryOpen(true);
                    }}
                    className="group aspect-square cursor-pointer overflow-hidden rounded-lg border border-brand-border"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={tLoc("galleryImageAlt", { index: index + 1 })}
                      loading="lazy"
                      className="h-full w-full object-cover transition-all group-hover:scale-105 group-hover:brightness-110"
                    />
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setGalleryOpen(true);
              }}
              className="mt-6 flex h-9 w-full items-center justify-center rounded-lg border border-brand-border text-[10px] font-black uppercase tracking-widest text-brand-muted transition-colors hover:bg-neutral-50"
            >
              {tLoc("viewFullGallery")}
            </button>
            <BusinessGalleryDialog
              images={galleryImages}
              open={galleryOpen}
              onOpenChange={setGalleryOpen}
            />
          </>
        ) : (
          <>
            <h2 className="business-section-label mb-4 shrink-0">
              {tLoc("galleryTitle")}
            </h2>
            <div className="flex flex-1 items-center justify-center">
              <ExperienceEmptyState
                icon={Images}
                message={portfolioEmptyMessage}
              />
            </div>
          </>
        )}
      </EditableSectionCard>
    </section>
  );
}

function LocationSideCard({
  editable,
  onEditContact,
  editLabel,
  children,
}: {
  editable: boolean;
  onEditContact?: () => void;
  editLabel?: string;
  children: ReactNode;
}) {
  return (
    <EditableSectionCard
      editable={editable}
      onEdit={onEditContact}
      editLabel={editLabel}
      className={LOCATION_CARD_CLASS}
    >
      {children}
    </EditableSectionCard>
  );
}

function EditableSectionCard({
  editable,
  onEdit,
  editLabel,
  className,
  children,
}: {
  editable: boolean;
  onEdit?: () => void;
  editLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  const shellClass = cn(className, editableWorkspaceShellClasses(editable));

  if (editable && onEdit) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={onEdit}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onEdit();
          }
        }}
        className={cn(shellClass, "relative text-left outline-none")}
        aria-label={editLabel}
      >
        <PageWorkspaceEditBadge label={editLabel} placement="corner" size="md" />
        {children}
      </div>
    );
  }

  return <div className={shellClass}>{children}</div>;
}
