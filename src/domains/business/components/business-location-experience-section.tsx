"use client";

import { useMemo, useState } from "react";
import { Clock, Globe, MapPin, Phone } from "lucide-react";
import { useTranslations } from "next-intl";
import type { BusinessPublic, Good, Service } from "@/domains/business/schemas";
import type { BusinessContactLink } from "@/domains/business/components/business-contact-links";
import { resolveLocationExperienceData } from "@/domains/business/components/business-location-experience-utils";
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
  goods?: Good[];
};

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
      <Phone className="size-3.5 shrink-0 text-brand-accent" strokeWidth={2} aria-hidden />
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
  goods = [],
}: BusinessLocationExperienceSectionProps) {
  const t = useTranslations("business");
  const tLoc = useTranslations("business.locationExperience");
  const [galleryOpen, setGalleryOpen] = useState(false);

  const data = useMemo(
    () =>
      resolveLocationExperienceData(business, slug, {
        services,
        goods,
        contactLabels: {
          instagram: t("instagram"),
          telegram: t("telegram"),
        },
        hoursFallbackLabel: tLoc("hoursFallbackLabel"),
      }),
    [business, slug, services, goods, t, tLoc],
  );

  if (!data) return null;

  const {
    address,
    areaLabel,
    mapCenter,
    directionsUrl,
    openingHours,
    connectLinks,
    galleryImages,
  } = data;

  const showLocation = Boolean(address);
  const showHours = openingHours.length > 0;
  const showConnect = connectLinks.length > 0;
  const showGallery = galleryImages.length > 0;
  const showLeft = showLocation || showHours || showConnect;

  return (
    <section className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-3">
      {showLeft ? (
        <div className="business-card group flex flex-col p-5 md:col-span-1">
          <div className="space-y-6">
            {showLocation ? (
              <div>
                <h2 className="business-section-label mb-3">{tLoc("locationTitle")}</h2>
                <div className="mb-4 flex items-start gap-3">
                  <div className="rounded-lg bg-neutral-100 p-2">
                    <MapPin className="size-4 text-brand-accent" aria-hidden />
                  </div>
                  <div>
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
                />
              </div>
            ) : null}

            {showHours ? (
              <div
                className={
                  showLocation ? "border-t border-brand-border pt-6" : undefined
                }
              >
                <h2 className="business-section-label mb-3">
                  {tLoc("openingHoursTitle")}
                </h2>
                <div className="space-y-2">
                  {openingHours.map((row) => {
                    const hoursText =
                      row.highlight && row.hours === "Closed"
                        ? tLoc("closed")
                        : row.hours;
                    return (
                      <div
                        key={`${row.label}-${row.hours}`}
                        className="flex items-center justify-between text-[11px]"
                      >
                        <span
                          className={
                            row.highlight
                              ? "flex items-center gap-1.5 font-bold text-brand-accent"
                              : "font-bold text-brand-text"
                          }
                        >
                          {row.highlight ? (
                            <Clock className="size-3 shrink-0" aria-hidden />
                          ) : null}
                          {row.label}
                        </span>
                        <span
                          className={
                            row.highlight
                              ? "font-black text-brand-accent"
                              : "font-medium text-brand-muted"
                          }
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
                className={
                  showLocation || showHours
                    ? "border-t border-brand-border pt-6"
                    : undefined
                }
              >
                <h2 className="business-section-label mb-3">{tLoc("connectTitle")}</h2>
                <div className="flex flex-wrap gap-2">
                  {connectLinks.map((link) => {
                    const isPhone = link.href.startsWith("tel:");
                    return (
                      <a
                        key={`${link.href}-${link.label}`}
                        href={link.href}
                        target={
                          isPhone || !link.href.startsWith("http")
                            ? undefined
                            : "_blank"
                        }
                        rel={
                          link.href.startsWith("http")
                            ? "noopener noreferrer"
                            : undefined
                        }
                        className={cn(
                          "business-contact-link-compact",
                          socialBrandHoverClass(link.brand),
                        )}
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
        </div>
      ) : null}

      {showGallery ? (
        <div className="business-card flex flex-col justify-between p-5 md:col-span-2">
          <div>
            <h2 className="business-section-label mb-4">{tLoc("galleryTitle")}</h2>
            <div className="grid grid-cols-3 gap-3">
              {galleryImages.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  onClick={() => setGalleryOpen(true)}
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
            onClick={() => setGalleryOpen(true)}
            className="mt-6 flex h-9 w-full items-center justify-center rounded-lg border border-brand-border text-[10px] font-black uppercase tracking-widest text-brand-muted transition-colors hover:bg-neutral-50"
          >
            {tLoc("viewFullGallery")}
          </button>
          <BusinessGalleryDialog
            images={galleryImages}
            open={galleryOpen}
            onOpenChange={setGalleryOpen}
          />
        </div>
      ) : null}
    </section>
  );
}
