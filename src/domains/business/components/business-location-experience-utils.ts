import { DEMO_CAFE_MEDIA } from "@/domains/business/demo-cafe-media";
import { portfolioImagesFromSocialLinks } from "@/domains/business/lib/portfolio-gallery";
import type {
  BusinessPublic,
  Product,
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

export type OpeningHoursStatus = "open" | "closed";

const DAY_INDEX: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

function parseDayToken(token: string): number | null {
  const normalized = token.trim().toLowerCase();
  return (
    DAY_INDEX[normalized] ??
    DAY_INDEX[normalized.slice(0, 3)] ??
    null
  );
}

function parseDayRange(label: string): number[] {
  const normalized = label.trim();
  const rangeMatch = normalized.match(/^(\w+)\s*[-–—]\s*(\w+)$/i);
  if (rangeMatch) {
    const start = parseDayToken(rangeMatch[1]);
    const end = parseDayToken(rangeMatch[2]);
    if (start == null || end == null || start > end) return [];
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }

  const single = parseDayToken(normalized);
  return single == null ? [] : [single];
}

function parseTimeToMinutes(time: string): number | null {
  const match = time.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function parseHoursRange(
  hours: string,
): { start: number; end: number } | "closed" | null {
  if (/^closed$/i.test(hours.trim())) return "closed";

  const match = hours.match(/(\d{1,2}:\d{2})\s*[—–-]\s*(\d{1,2}:\d{2})/);
  if (!match) return null;

  const start = parseTimeToMinutes(match[1]);
  const end = parseTimeToMinutes(match[2]);
  if (start == null || end == null || start >= end) return null;
  return { start, end };
}

export function isOpeningHoursRowToday(
  row: OpeningHoursRow,
  now: Date = new Date(),
): boolean {
  return parseDayRange(row.label).includes(now.getDay());
}

export function resolveOpeningHoursStatus(
  rows: OpeningHoursRow[],
  now: Date = new Date(),
): OpeningHoursStatus | null {
  if (rows.length === 0) return null;

  const today = now.getDay();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  for (const row of rows) {
    const days = parseDayRange(row.label);
    if (!days.includes(today)) continue;

    const schedule = parseHoursRange(row.hours);
    if (schedule === "closed") return "closed";
    if (schedule == null) return null;

    return currentMinutes >= schedule.start && currentMinutes < schedule.end
      ? "open"
      : "closed";
  }

  return null;
}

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
  products: Product[] = [],
): string[] {
  const fromPortfolioLinks = portfolioImagesFromSocialLinks(business.socialLinks);
  if (fromPortfolioLinks.length > 0) {
    return fromPortfolioLinks;
  }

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

  for (const item of [...services, ...products]) {
    if (item.active !== false) add(item.image);
    if (images.length >= 6) return images;
  }

  add(business.banner);
  add(business.logo);

  return images.slice(0, 6);
}

export type ResolveLocationExperienceOptions = {
  services?: Service[];
  products?: Product[];
  contactLabels: { instagram: string; telegram: string; email: string };
  hoursFallbackLabel: string;
};

export function resolveLocationExperienceData(
  business: BusinessPublic,
  slug: string,
  options: ResolveLocationExperienceOptions,
): LocationExperienceData {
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
    options.products,
  );

  const hasLocation = Boolean(address);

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
