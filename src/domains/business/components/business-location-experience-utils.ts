import { DEMO_CAFE_MEDIA } from "@/domains/business/demo-cafe-media";
import type {
  BusinessPublic,
  Good,
  Service,
  SocialLink,
} from "@/domains/business/schemas";
import { buildBusinessContactLinks } from "@/domains/business/components/business-contact-links";
import type { BusinessContactLink } from "@/domains/business/components/business-contact-links";

import type { MapCenter } from "@/domains/business/lib/map-embed";

export type { MapCenter };

export type OpeningHoursRow = {
  label: string;
  hours: string;
  highlight?: boolean;
};

export type LocationExperienceData = {
  address: string | null;
  areaLabel: string | null;
  mapCenter: MapCenter | null;
  directionsUrl: string | null;
  openingHours: OpeningHoursRow[];
  connectLinks: BusinessContactLink[];
  galleryImages: string[];
};

export function findMapsDirectionsUrl(
  socialLinks: SocialLink[] | null | undefined,
  address: string,
): string | null {
  for (const link of socialLinks ?? []) {
    const url = link.url.toLowerCase();
    if (
      url.includes("maps.google") ||
      url.includes("google.com/maps") ||
      url.includes("goo.gl/maps")
    ) {
      return link.url;
    }
  }
  const trimmed = address.trim();
  if (!trimmed) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}

function getDemoOverrides(slug: string) {
  if (slug !== "demo-cafe") return null;
  return DEMO_CAFE_MEDIA;
}

export function resolveOpeningHours(
  business: BusinessPublic,
  slug: string,
  hoursFallbackLabel: string,
): OpeningHoursRow[] {
  const demo = getDemoOverrides(slug);
  if (demo?.openingHours) {
    return [...demo.openingHours];
  }

  const raw = business.businessHours?.trim();
  if (!raw) return [];

  return [{ label: hoursFallbackLabel, hours: raw }];
}

export function resolveGalleryImages(
  business: BusinessPublic,
  slug: string,
  services: Service[] = [],
  goods: Good[] = [],
): string[] {
  const demo = getDemoOverrides(slug);
  if (demo?.galleryImages) {
    return [...demo.galleryImages];
  }

  const seen = new Set<string>();
  const images: string[] = [];

  const add = (url: string | null | undefined) => {
    const trimmed = url?.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    images.push(trimmed);
  };

  for (const item of [...services, ...goods]) {
    if (item.active !== false) add(item.image);
    if (images.length >= 6) return images;
  }

  add(business.banner);
  add(business.logo);

  return images.slice(0, 6);
}

export type ResolveLocationExperienceOptions = {
  services?: Service[];
  goods?: Good[];
  contactLabels: { instagram: string; telegram: string };
  hoursFallbackLabel: string;
};

export function resolveLocationExperienceData(
  business: BusinessPublic,
  slug: string,
  options: ResolveLocationExperienceOptions,
): LocationExperienceData | null {
  const demo = getDemoOverrides(slug);
  const address = business.address?.trim() || null;
  const areaLabel =
    demo?.areaLabel ??
    (business.category?.trim() ? business.category.trim().toUpperCase() : null);

  const openingHours = resolveOpeningHours(
    business,
    slug,
    options.hoursFallbackLabel,
  );
  const connectLinks = buildBusinessContactLinks(business, options.contactLabels);
  const galleryImages = resolveGalleryImages(
    business,
    slug,
    options.services,
    options.goods,
  );

  const hasLocation = Boolean(address);
  const hasContent =
    hasLocation ||
    openingHours.length > 0 ||
    connectLinks.length > 0 ||
    galleryImages.length > 0;

  if (!hasContent) return null;

  const directionsUrl = address
    ? findMapsDirectionsUrl(business.socialLinks, address)
    : null;

  return {
    address,
    areaLabel: hasLocation ? areaLabel : null,
    mapCenter: demo?.mapCenter ?? null,
    directionsUrl,
    openingHours,
    connectLinks,
    galleryImages,
  };
}
