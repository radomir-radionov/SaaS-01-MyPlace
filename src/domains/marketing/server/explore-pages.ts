import {
  listPublicCatalogCategories,
  listPublicCatalogPages,
} from "@/domains/business/server";
import {
  categoryToExploreSlug,
  locationToExploreSlug,
  resolveCategoryFromExploreSlug,
  resolveLocationFromExploreSlug,
} from "@/domains/business/lib/explore-slug";
import type { CatalogSearchBusinessHit } from "@/domains/business/schemas";
import { CATALOG_HOME_PAGE_SIZE } from "@/domains/business/schemas";

export type ExploreLocationPageData = Readonly<{
  citySlug: string;
  categorySlug: string | null;
  locationLabel: string;
  categoryLabel: string | null;
  businesses: CatalogSearchBusinessHit[];
}>;

export async function loadExploreLocationPageData(
  citySlug: string,
  categorySlug?: string | null,
): Promise<ExploreLocationPageData | null> {
  const facets = await listPublicCatalogCategories();
  const locationLabel = resolveLocationFromExploreSlug(
    citySlug,
    facets.locations,
  );
  if (!locationLabel) return null;

  const categoryLabel = categorySlug
    ? resolveCategoryFromExploreSlug(categorySlug, facets.categories)
    : null;
  if (categorySlug && !categoryLabel) return null;

  const catalog = await listPublicCatalogPages({
    kind: "businesses",
    location: [locationLabel],
    category: categoryLabel ? [categoryLabel] : undefined,
    limit: CATALOG_HOME_PAGE_SIZE,
    offset: 0,
  });

  return {
    citySlug: locationToExploreSlug(locationLabel),
    categorySlug: categoryLabel ? categoryToExploreSlug(categoryLabel) : null,
    locationLabel,
    categoryLabel,
    businesses: catalog.businesses,
  };
}

export async function listExploreSitemapPaths(): Promise<string[]> {
  const facets = await listPublicCatalogCategories();
  const paths = new Set<string>();

  for (const location of facets.popularLocations) {
    const citySlug = locationToExploreSlug(location);
    paths.add(`/explore/${citySlug}`);
  }

  for (const location of facets.popularLocations) {
    const citySlug = locationToExploreSlug(location);
    for (const category of facets.categories.slice(0, 5)) {
      paths.add(`/explore/${citySlug}/${categoryToExploreSlug(category)}`);
    }
  }

  return [...paths];
}
