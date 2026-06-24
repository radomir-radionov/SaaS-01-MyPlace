import type { CatalogSearchBusinessHit } from "@/domains/business/schemas";
import { getSiteUrl } from "@/shared/lib/site-url";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";

function absoluteUrl(path: string): string {
  const base = getSiteUrl().replace(/\/$/, "");
  return path.startsWith("http")
    ? path
    : `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

function localizedPath(locale: string, path: string): string {
  return withLocalePrefix(locale, path);
}

export function buildExploreBreadcrumbJsonLd(
  locale: string,
  locationLabel: string,
  categoryLabel: string | null,
  citySlug: string,
  categorySlug: string | null,
): Record<string, unknown> {
  const items: Record<string, unknown>[] = [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: absoluteUrl(localizedPath(locale, "/")),
    },
    {
      "@type": "ListItem",
      position: 2,
      name: locationLabel,
      item: absoluteUrl(localizedPath(locale, `/explore/${citySlug}`)),
    },
  ];

  if (categoryLabel && categorySlug) {
    items.push({
      "@type": "ListItem",
      position: 3,
      name: categoryLabel,
      item: absoluteUrl(
        localizedPath(locale, `/explore/${citySlug}/${categorySlug}`),
      ),
    });
  }

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items,
  };
}

export function buildExploreBusinessItemListJsonLd(
  locale: string,
  locationLabel: string,
  categoryLabel: string | null,
  businesses: readonly CatalogSearchBusinessHit[],
): Record<string, unknown> {
  const listName = categoryLabel
    ? `${categoryLabel} in ${locationLabel}`
    : `Businesses in ${locationLabel}`;

  const itemListElement = businesses.map((business, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: business.name,
    url: absoluteUrl(
      localizedPath(locale, `/business/${business.slug}`),
    ),
  }));

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: listName,
    numberOfItems: itemListElement.length,
    itemListElement,
  };
}

export function buildExplorePageJsonLd(
  locale: string,
  locationLabel: string,
  categoryLabel: string | null,
  businesses: readonly CatalogSearchBusinessHit[],
  citySlug: string,
  categorySlug: string | null,
): Record<string, unknown>[] {
  return [
    buildExploreBreadcrumbJsonLd(
      locale,
      locationLabel,
      categoryLabel,
      citySlug,
      categorySlug,
    ),
    buildExploreBusinessItemListJsonLd(
      locale,
      locationLabel,
      categoryLabel,
      businesses,
    ),
  ];
}
