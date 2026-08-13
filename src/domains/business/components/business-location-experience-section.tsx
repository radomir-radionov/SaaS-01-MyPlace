"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  Clock,
  Images,
  MapPin,
  type LucideIcon,
} from "lucide-react";
import {
  PageWorkspaceEditButton,
  editableWorkspaceShellClasses,
} from "@/domains/business/components/page-workspace-edit-control";
import { useTranslations } from "next-intl";
import type { BusinessContactDraft } from "@/domains/business/hooks/use-dashboard-page-business-draft";
import type { BusinessPublic } from "@/domains/business/schemas";
import {
  isOpeningHoursRowToday,
  resolveLocationExperienceData,
  resolveOpeningHoursStatus,
} from "@/domains/business/components/business-location-experience-utils";
import { BusinessGalleryDialog } from "@/domains/business/components/business-gallery-dialog";
import { BusinessGalleryImagePreviewDialog } from "@/domains/business/components/business-gallery-image-preview-dialog";
import { BusinessGalleryImage } from "@/domains/business/components/business-gallery-image";
import { BusinessMapPreview } from "@/domains/business/components/business-map-preview";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import {
  BUSINESS_PORTFOLIO_PREVIEW_GRID_CELL_CLASS,
  BUSINESS_PORTFOLIO_PREVIEW_GRID_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { trimDisplayDescription } from "@/domains/business/lib/trim-display-description";
import { cn } from "@/shared/lib/utils";

export type BusinessLocationExperienceSectionProps = {
  business: BusinessPublic;
  slug: string;
  editable?: boolean;
  visitDraft?: BusinessContactDraft;
  onEditContact?: () => void;
  onEditPortfolio?: () => void;
  editLabel?: string;
};

const LOCATION_CARD_CLASS = cn(
  "business-card flex min-h-0 min-w-0 flex-col p-4 min-[375px]:p-5 md:max-[1219px]:w-full",
  "min-[1220px]:col-span-1 min-[1220px]:h-full",
);

const PORTFOLIO_PREVIEW_COUNT = 8;

const PORTFOLIO_GRID_CELL_CLASS = cn(
  BUSINESS_PORTFOLIO_PREVIEW_GRID_CELL_CLASS,
  "rounded-lg border border-brand-border",
);

type PortfolioPreviewSlot =
  | { kind: "image"; url: string }
  | { kind: "empty" };

function buildPortfolioPreviewSlots(
  imageUrls: readonly string[],
  previewCount: number,
  padEmptySlots: boolean,
): PortfolioPreviewSlot[] {
  const slots: PortfolioPreviewSlot[] = imageUrls
    .slice(0, previewCount)
    .map((url) =>
      url.trim() ? { kind: "image" as const, url: url.trim() } : { kind: "empty" as const },
    );

  if (padEmptySlots) {
    while (slots.length < previewCount) {
      slots.push({ kind: "empty" });
    }
  }

  return slots;
}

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
      <div className="rounded-lg bg-muted p-2">
        <Icon className="size-4 text-brand-muted" strokeWidth={2} aria-hidden />
      </div>
      <p className="text-sm text-brand-muted">{message}</p>
    </div>
  );
}

export function BusinessLocationExperienceSection({
  business,
  slug,
  editable = false,
  visitDraft,
  onEditContact,
  onEditPortfolio,
  editLabel,
}: BusinessLocationExperienceSectionProps) {
  const t = useTranslations("business");
  const tLoc = useTranslations("business.locationExperience");
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryInitialIndex, setGalleryInitialIndex] = useState(0);
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    alt: string;
  } | null>(null);
  const [failedGalleryUrls, setFailedGalleryUrls] = useState<
    ReadonlySet<string>
  >(() => new Set());

  const businessForDisplay = useMemo((): BusinessPublic => {
    if (!editable || !visitDraft) return business;
    return {
      ...business,
      address: visitDraft.address,
      businessHours: visitDraft.businessHours.trim() || null,
      mapLatitude: visitDraft.mapLatitude,
      mapLongitude: visitDraft.mapLongitude,
    };
  }, [business, editable, visitDraft]);

  const data = useMemo(
    () =>
      resolveLocationExperienceData(businessForDisplay, slug, {
        contactLabels: {
          instagram: t("instagram"),
          telegram: t("telegram"),
          email: t("email"),
          phone: t("phone"),
        },
        hoursFallbackLabel: tLoc("hoursFallbackLabel"),
      }),
    [businessForDisplay, slug, t, tLoc],
  );

  const {
    address,
    areaLabel,
    mapCenter,
    directionsUrl,
    openingHours,
    galleryImages,
  } = data ?? {
    address: business.address?.trim() || null,
    areaLabel: null,
    mapCenter: null,
    directionsUrl: null,
    openingHours: [],
    galleryImages: [],
  };

  const hasAddress = Boolean(address);
  const showHours = openingHours.length > 0;
  const openingHoursStatus = useMemo(
    () => (showHours ? resolveOpeningHoursStatus(openingHours) : null),
    [openingHours, showHours],
  );
  const locationEmptyMessage = tLoc("locationNotProvided");
  const openingHoursEmptyMessage = tLoc("hoursNotProvided");
  const portfolioEmptyMessage = tLoc("portfolioNotProvided");

  const filledGalleryImages = useMemo(
    () => galleryImages.map((url) => url.trim()).filter(Boolean),
    [galleryImages],
  );

  const galleryImagesForGrid = editable ? galleryImages : filledGalleryImages;
  const portfolioPreviewSlots = useMemo(
    () =>
      buildPortfolioPreviewSlots(
        editable ? galleryImages : filledGalleryImages,
        PORTFOLIO_PREVIEW_COUNT,
        editable,
      ),
    [editable, galleryImages, filledGalleryImages],
  );
  const portfolioOverflowCount =
    filledGalleryImages.length > PORTFOLIO_PREVIEW_COUNT
      ? filledGalleryImages.length - PORTFOLIO_PREVIEW_COUNT
      : 0;
  const hasPublicGallery = filledGalleryImages.length > 0;
  const portfolioDescription = trimDisplayDescription(business.description);

  const portfolioCardClass = cn(
    "business-card flex min-h-0 min-w-0 flex-col p-4 min-[375px]:p-5 min-[1220px]:col-span-2",
    hasPublicGallery || (editable && galleryImages.length > 0)
      ? "min-[1220px]:self-start"
      : "min-h-64",
  );

  return (
    <section
      id="business-visit"
      className="mb-6 grid grid-cols-1 gap-4 md:mb-8 md:gap-5 min-[1220px]:grid-cols-3 min-[1220px]:items-stretch min-[1220px]:gap-6"
    >
      <LocationSideCard
        editable={editable}
        onEditContact={onEditContact}
        editLabel={editLabel}
      >
        <header className="business-page-section-title-block shrink-0">
          <h2 className="business-page-section-title">{tLoc("visitSectionTitle")}</h2>
        </header>
        <div className={cn("flex min-h-0 flex-1 flex-col gap-6", LOCATION_TABLET_ROW)}>
          <div className="min-w-0 md:max-[1219px]:flex-[1.35]">
            <h3 className="business-section-label mb-3">{tLoc("locationTitle")}</h3>
            {hasAddress ? (
              <>
                <div className="mb-4 flex items-start gap-3">
                  <div className="rounded-lg bg-muted p-2">
                    <MapPin className="size-4 text-brand-muted" aria-hidden />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold leading-tight text-brand-text">
                      {address}
                    </p>
                    {areaLabel ? (
                      <p className="text-xs uppercase tracking-wider text-brand-muted">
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

          <div
            className={cn(
              "flex min-h-0 flex-1 flex-col gap-6",
              LOCATION_DETAILS_COLUMN,
            )}
          >
            <div className="border-t border-brand-border pt-6 md:max-[1219px]:border-t-0 md:max-[1219px]:pt-0">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="business-section-label">
                  {tLoc("openingHoursTitle")}
                </h3>
                {openingHoursStatus ? (
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wider",
                      openingHoursStatus === "open"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-muted text-brand-text",
                    )}
                  >
                    {openingHoursStatus === "open"
                      ? tLoc("openNow")
                      : tLoc("closedNow")}
                  </span>
                ) : null}
              </div>
              {showHours ? (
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
              ) : (
                <p className="text-sm text-brand-muted">
                  {openingHoursEmptyMessage}
                </p>
              )}
            </div>
          </div>
        </div>
      </LocationSideCard>

      <EditableSectionCard
        editable={editable}
        onEdit={onEditPortfolio}
        editLabel={editLabel}
        className={portfolioCardClass}
      >
        {galleryImagesForGrid.length > 0 ? (
          <>
            <header className="business-page-section-title-block min-[1220px]:mb-5">
              <h2 className="business-page-section-title">{tLoc("galleryTitle")}</h2>
            </header>
            <div className={BUSINESS_PORTFOLIO_PREVIEW_GRID_CLASS}>
              {portfolioPreviewSlots.map((slot, index) => {
                if (
                  slot.kind === "empty" ||
                  (slot.kind === "image" && failedGalleryUrls.has(slot.url))
                ) {
                  return (
                    <div
                      key={`portfolio-empty-${index}`}
                      className={PORTFOLIO_GRID_CELL_CLASS}
                      aria-hidden
                    >
                      <CatalogMediaPlaceholder variant="gallery" />
                    </div>
                  );
                }

                const isLastPreviewCell =
                  index === portfolioPreviewSlots.length - 1;
                const isOverflowCell =
                  portfolioOverflowCount > 0 && isLastPreviewCell;
                const imageAlt = tLoc("galleryImageAlt", { index: index + 1 });
                const cellClassName = cn(
                  PORTFOLIO_GRID_CELL_CLASS,
                  !editable && "group relative cursor-pointer",
                );
                const cellImage = (
                  <>
                    <BusinessGalleryImage
                      src={slot.url}
                      alt={imageAlt}
                      className={
                        editable
                          ? undefined
                          : "transition-all group-hover:scale-105 group-hover:brightness-110"
                      }
                      onError={() => {
                        setFailedGalleryUrls((prev) => {
                          const next = new Set(prev);
                          next.add(slot.url);
                          return next;
                        });
                      }}
                    />
                    {isOverflowCell ? (
                      <span
                        className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/45 text-2xl font-black tabular-nums tracking-tight text-white transition-colors group-hover:bg-black/55 min-[375px]:text-3xl min-[1220px]:text-3xl"
                        aria-hidden
                      >
                        +{portfolioOverflowCount}
                      </span>
                    ) : null}
                  </>
                );

                const openPublicGalleryAt = (focusIndex: number) => {
                  setPreviewImage(null);
                  setGalleryInitialIndex(
                    Math.min(
                      focusIndex,
                      Math.max(0, filledGalleryImages.length - 1),
                    ),
                  );
                  setGalleryOpen(true);
                };

                if (editable) {
                  return (
                    <div
                      key={`${slot.url}-${index}`}
                      className={cellClassName}
                    >
                      {cellImage}
                    </div>
                  );
                }

                return (
                  <button
                    key={`${slot.url}-${index}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isOverflowCell) {
                        openPublicGalleryAt(PORTFOLIO_PREVIEW_COUNT);
                        return;
                      }
                      if (portfolioOverflowCount > 0) {
                        setPreviewImage({ url: slot.url, alt: imageAlt });
                        return;
                      }
                      openPublicGalleryAt(index);
                    }}
                    aria-label={
                      isOverflowCell
                        ? tLoc("galleryPreviewMoreAria", {
                            count: portfolioOverflowCount,
                          })
                        : imageAlt
                    }
                    className={cellClassName}
                  >
                    {cellImage}
                  </button>
                );
              })}
            </div>
            {!editable ? (
              <>
                <BusinessGalleryDialog
                  images={filledGalleryImages}
                  open={galleryOpen}
                  onOpenChange={setGalleryOpen}
                  initialIndex={galleryInitialIndex}
                />
                <BusinessGalleryImagePreviewDialog
                  imageUrl={previewImage?.url ?? null}
                  alt={previewImage?.alt ?? ""}
                  open={previewImage !== null}
                  onOpenChange={(open) => {
                    if (!open) setPreviewImage(null);
                  }}
                />
              </>
            ) : null}
          </>
        ) : (
          <>
            <header className="business-page-section-title-block">
              <h2 className="business-page-section-title">{tLoc("galleryTitle")}</h2>
            </header>
            {portfolioDescription && !editable ? (
              <p className="text-sm leading-relaxed text-brand-text/80 whitespace-pre-wrap">
                {portfolioDescription}
              </p>
            ) : (
              <div className="flex flex-1 items-center justify-center">
                <ExperienceEmptyState
                  icon={Images}
                  message={portfolioEmptyMessage}
                />
              </div>
            )}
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
        {children}
        <PageWorkspaceEditButton
          label={editLabel}
          size="md"
          placement="corner-bottom"
          stopPropagation
          pulse="hover"
          onClick={onEdit}
          aria-label={editLabel}
          className="z-20"
        />
      </div>
    );
  }

  return <div className={shellClass}>{children}</div>;
}
