import {
  canonicalizeBusinessCategory,
  isLegacyBusinessCategory,
} from "@/domains/business/lib/canonicalize-business-category";
import {
  BUSINESS_CATEGORIES,
  BUSINESS_CATEGORY_BEAUTY,
  BUSINESS_CATEGORY_SPA_COSMETOLOGY,
  BUSINESS_CATEGORY_FITNESS,
  BUSINESS_CATEGORY_CONSULTATIONS,
  BUSINESS_CATEGORY_HANDMADE,
  BUSINESS_CATEGORY_FLOWERS,
  BUSINESS_CATEGORY_JEWELRY,
  BUSINESS_CATEGORY_EVENTS,
  BUSINESS_CATEGORY_PHOTOGRAPHY_VIDEO,
  BUSINESS_CATEGORY_OTHER,
  DEFAULT_BUSINESS_CATEGORY,
  isBusinessCategoryPreset,
} from "@/domains/business/business-category-presets";

export {
  BUSINESS_CATEGORIES,
  BUSINESS_CATEGORY_BEAUTY,
  BUSINESS_CATEGORY_SPA_COSMETOLOGY,
  BUSINESS_CATEGORY_FITNESS,
  BUSINESS_CATEGORY_CONSULTATIONS,
  BUSINESS_CATEGORY_HANDMADE,
  BUSINESS_CATEGORY_FLOWERS,
  BUSINESS_CATEGORY_JEWELRY,
  BUSINESS_CATEGORY_EVENTS,
  BUSINESS_CATEGORY_PHOTOGRAPHY_VIDEO,
  BUSINESS_CATEGORY_OTHER,
  DEFAULT_BUSINESS_CATEGORY,
  isBusinessCategoryPreset,
  type BusinessCategoryPreset,
} from "@/domains/business/business-category-presets";

/** Category options for home catalog / explore filters (fixed launch list). */
export function listCatalogFacetCategories(): string[] {
  return orderBusinessCategoriesForSelect([...BUSINESS_CATEGORIES]);
}

/** Predefined categories plus non-legacy custom values from businesses. */
export function mergeBusinessCategories(existing: string[] = []): string[] {
  const merged = new Set<string>(BUSINESS_CATEGORIES);
  for (const value of existing) {
    const trimmed = value.trim();
    if (!trimmed) continue;
    const canonical = canonicalizeBusinessCategory(trimmed);
    merged.add(canonical);
    if (
      !isBusinessCategoryPreset(trimmed) &&
      !isLegacyBusinessCategory(trimmed) &&
      canonical === trimmed
    ) {
      merged.add(trimmed);
    }
  }
  return orderBusinessCategoriesForSelect([...merged]);
}

const compareCategoryLabels = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: "base" });

const PINNED_CATEGORY_ORDER: readonly string[] = [
  DEFAULT_BUSINESS_CATEGORY,
  BUSINESS_CATEGORY_BEAUTY,
  BUSINESS_CATEGORY_SPA_COSMETOLOGY,
  BUSINESS_CATEGORY_FITNESS,
  BUSINESS_CATEGORY_CONSULTATIONS,
  BUSINESS_CATEGORY_HANDMADE,
  BUSINESS_CATEGORY_FLOWERS,
  BUSINESS_CATEGORY_JEWELRY,
  BUSINESS_CATEGORY_EVENTS,
  BUSINESS_CATEGORY_PHOTOGRAPHY_VIDEO,
  BUSINESS_CATEGORY_OTHER,
];

function categorySortRank(category: string): number {
  const pinned = PINNED_CATEGORY_ORDER.indexOf(category);
  if (pinned >= 0) return pinned;
  return PINNED_CATEGORY_ORDER.length;
}

/** Pinned launch order for presets; extra DB values sort alphabetically before Other. */
export function orderBusinessCategoriesForSelect(categories: string[]): string[] {
  const unique = [...new Set(categories.filter((c) => c.trim()))];
  const hasOther = unique.includes(BUSINESS_CATEGORY_OTHER);
  const rest = unique.filter((c) => c !== BUSINESS_CATEGORY_OTHER);

  rest.sort((a, b) => {
    const rankDiff = categorySortRank(a) - categorySortRank(b);
    if (rankDiff !== 0) return rankDiff;
    return compareCategoryLabels(a, b);
  });

  return hasOther ? [...rest, BUSINESS_CATEGORY_OTHER] : rest;
}
