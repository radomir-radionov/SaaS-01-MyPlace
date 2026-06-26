import { slugify } from "@/shared/lib/slugify";

export function locationToExploreSlug(location: string): string {
  return slugify(location, 64);
}

export function categoryToExploreSlug(category: string): string {
  return slugify(category, 64);
}

export function buildExploreLocationHref(
  location: string,
  category?: string | null,
): string {
  const citySlug = locationToExploreSlug(location);
  if (!category?.trim()) {
    return `/explore/${citySlug}`;
  }
  return `/explore/${citySlug}/${categoryToExploreSlug(category)}`;
}

export function resolveLocationFromExploreSlug(
  citySlug: string,
  locations: readonly string[],
): string | null {
  const needle = citySlug.trim().toLowerCase();
  if (!needle) return null;
  for (const location of locations) {
    if (locationToExploreSlug(location) === needle) {
      return location;
    }
  }
  return null;
}

export function resolveCategoryFromExploreSlug(
  categorySlug: string,
  categories: readonly string[],
): string | null {
  const needle = categorySlug.trim().toLowerCase();
  if (!needle) return null;
  for (const category of categories) {
    if (categoryToExploreSlug(category) === needle) {
      return category;
    }
  }
  return null;
}
