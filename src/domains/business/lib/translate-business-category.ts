import { isBusinessCategoryPreset } from "@/domains/business/business-category-presets";
import { canonicalizeBusinessCategory } from "@/domains/business/lib/canonicalize-business-category";

/** Stable key for preset business categories. */
export function businessCategoryToI18nKey(category: string): string {
  return category
    .toLowerCase()
    .replace(/\s*&\s*/g, "_and_")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export function getBusinessCategoryI18nKey(
  category: string,
): string | null {
  const canonical = canonicalizeBusinessCategory(category);
  if (!isBusinessCategoryPreset(canonical)) return null;
  return businessCategoryToI18nKey(canonical);
}

/** Russian labels for preset {@link BUSINESS_CATEGORIES}. */
export const BUSINESS_CATEGORY_LABELS_RU: Record<string, string> = {
  general: "Общее",
  beauty: "Красота",
  spa_and_cosmetology: "СПА и косметология",
  fitness: "Фитнес",
  consultations: "Консультации",
  handmade: "Ремесло",
  flowers: "Цветы",
  jewelry: "Украшения",
  events: "Мероприятия",
  photography_and_video: "Фото и видео",
  other: "Другое",
};

export function translateBusinessCategoryForLocale(
  category: string,
  locale: string,
): string {
  const canonical = canonicalizeBusinessCategory(category);
  const key = getBusinessCategoryI18nKey(canonical);
  if (!key) return category;
  if (locale.startsWith("ru")) {
    return BUSINESS_CATEGORY_LABELS_RU[key] ?? canonical;
  }
  return isBusinessCategoryPreset(canonical) ? canonical : category;
}
