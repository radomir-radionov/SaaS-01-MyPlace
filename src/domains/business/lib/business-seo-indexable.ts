import {
  extractCatalogCity,
  isExploreEligibleCity,
} from "@/domains/business/lib/catalog-location";

/** Database seed listings used for demos — not meant to rank in production search. */
export const DEMO_SEED_BUSINESS_SLUGS = new Set([
  "demo-cafe",
  "demo-salon",
  "minsk-corner-bakery",
  "minsk-design-studio",
]);

export function hasIndexableBusinessAddress(
  address: string | null | undefined,
): boolean {
  const trimmed = address?.trim() ?? "";
  if (!trimmed) return false;
  const city = extractCatalogCity(trimmed);
  return city != null && isExploreEligibleCity(city);
}

export function isDemoSeedBusinessSlug(slug: string): boolean {
  return DEMO_SEED_BUSINESS_SLUGS.has(slug);
}

/** Opt in with NEXT_PUBLIC_INDEX_DEMO_CONTENT=true; default off in production. */
export function shouldIndexDemoSeedContent(): boolean {
  const flag = process.env.NEXT_PUBLIC_INDEX_DEMO_CONTENT?.trim().toLowerCase();
  if (flag === "true") return true;
  if (flag === "false") return false;
  return process.env.NODE_ENV !== "production";
}

export function isBusinessPubliclyIndexable(input: {
  slug: string;
  address: string | null | undefined;
  pageActive: boolean;
}): boolean {
  if (!input.pageActive) return false;
  if (!hasIndexableBusinessAddress(input.address)) return false;
  if (isDemoSeedBusinessSlug(input.slug) && !shouldIndexDemoSeedContent()) {
    return false;
  }
  return true;
}

export function isCatalogSearchBusinessIndexable(business: {
  slug: string;
  address: string;
}): boolean {
  return isBusinessPubliclyIndexable({
    slug: business.slug,
    address: business.address,
    pageActive: true,
  });
}
