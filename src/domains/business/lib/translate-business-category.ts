import { isBusinessCategoryPreset } from "@/domains/business/business-category-presets";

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
  if (!isBusinessCategoryPreset(category)) return null;
  return businessCategoryToI18nKey(category);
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
  const key = getBusinessCategoryI18nKey(category);
  if (!key) return category;
  if (locale.startsWith("ru")) {
    return BUSINESS_CATEGORY_LABELS_RU[key] ?? category;
  }
  return category;
}
