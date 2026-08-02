import { listCatalogFacetCategories } from "@/domains/business/business-categories";
import { canonicalizeBusinessCategory } from "@/domains/business/lib/canonicalize-business-category";
import {
  categoryToExploreSlug,
  locationToExploreSlug,
  resolveCategoryFromExploreSlug,
  resolveLocationFromExploreSlug,
} from "@/domains/business/lib/explore-slug";
import {
  EXPLORE_CITY_MIN_BUSINESSES,
  collectCatalogCities,
  extractCatalogCity,
  isExploreEligibleCity,
} from "@/domains/business/lib/catalog-location";
import type { CatalogSearchBusinessHit } from "@/domains/business/schemas";
import { CATALOG_HOME_PAGE_SIZE } from "@/domains/business/schemas";
import {
  listPublicBusinessLocationCategoryRows,
  listPublicCatalogPages,
} from "@/domains/business/server";

export type ExploreLocationPageData = Readonly<{
  citySlug: string;
  categorySlug: string | null;
  locationLabel: string;
  categoryLabel: string | null;
  businesses: CatalogSearchBusinessHit[];
  popularCategories: readonly string[];
  indexable: boolean;
}>;

function buildCityCategoryCounts(
  rows: readonly { address: string; category: string }[],
): Map<string, Map<string, number>> {
  const byCity = new Map<string, Map<string, number>>();
  for (const row of rows) {
    const city = extractCatalogCity(row.address);
    if (!city || !isExploreEligibleCity(city)) continue;
    const categoryCounts = byCity.get(city) ?? new Map<string, number>();
    const category = canonicalizeBusinessCategory(row.category);
    categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
    byCity.set(city, categoryCounts);
  }
  return byCity;
}

function categoriesWithBusinessesInCity(
  city: string,
  rows: readonly { address: string; category: string }[],
): string[] {
  const categories = new Set<string>();
  for (const row of rows) {
    const rowCity = extractCatalogCity(row.address);
    if (rowCity !== city) continue;
    categories.add(canonicalizeBusinessCategory(row.category));
  }
  return [...categories].sort((a, b) => a.localeCompare(b));
}

export async function loadExploreLocationPageData(
  citySlug: string,
  categorySlug?: string | null,
): Promise<ExploreLocationPageData | null> {
  const rows = await listPublicBusinessLocationCategoryRows();
  const allCities = collectCatalogCities(rows.map((row) => row.address));
  const locationLabel = resolveLocationFromExploreSlug(citySlug, allCities);
  if (!locationLabel || !isExploreEligibleCity(locationLabel)) return null;

  const facetCategories = listCatalogFacetCategories();
  const categoryLabel = categorySlug
    ? resolveCategoryFromExploreSlug(categorySlug, facetCategories)
    : null;
  if (categorySlug && !categoryLabel) return null;

  const catalog = await listPublicCatalogPages({
    kind: "businesses",
    location: [locationLabel],
    category: categoryLabel ? [categoryLabel] : undefined,
    limit: CATALOG_HOME_PAGE_SIZE,
    offset: 0,
  });

  if (categoryLabel && catalog.businesses.length === 0) return null;

  const isCategoryPage = Boolean(categoryLabel);
  const indexable = isCategoryPage
    ? catalog.businesses.length >= 1
    : catalog.businesses.length >= EXPLORE_CITY_MIN_BUSINESSES;

  const popularCategories = categoryLabel
    ? []
    : categoriesWithBusinessesInCity(locationLabel, rows).slice(0, 8);

  return {
    citySlug: locationToExploreSlug(locationLabel),
    categorySlug: categoryLabel ? categoryToExploreSlug(categoryLabel) : null,
    locationLabel,
    categoryLabel,
    businesses: catalog.businesses,
    popularCategories,
    indexable,
  };
}

export async function listExploreSitemapPaths(): Promise<string[]> {
  const rows = await listPublicBusinessLocationCategoryRows();
  const byCity = buildCityCategoryCounts(rows);
  const paths = new Set<string>();

  for (const [city, categoryCounts] of byCity.entries()) {
    const cityCount = [...categoryCounts.values()].reduce(
      (sum, count) => sum + count,
      0,
    );
    if (cityCount < EXPLORE_CITY_MIN_BUSINESSES) continue;

    const citySlug = locationToExploreSlug(city);
    paths.add(`/explore/${citySlug}`);

    for (const [category, count] of categoryCounts.entries()) {
      if (count < 1) continue;
      paths.add(
        `/explore/${citySlug}/${categoryToExploreSlug(category)}`,
      );
    }
  }

  return [...paths];
}
