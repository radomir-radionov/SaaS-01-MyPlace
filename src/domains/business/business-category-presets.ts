/** Default when a business has no category chosen yet. */
export const DEFAULT_BUSINESS_CATEGORY = "General";

/** Preset for owners who need a category not in the list. */
export const BUSINESS_CATEGORY_OTHER = "Other";

/** Salons, nails, lashes, barbers, makeup, etc. */
export const BUSINESS_CATEGORY_BEAUTY = "Beauty";

/** Facials, peels, spa rituals, cosmetology, therapeutic massage studios. */
export const BUSINESS_CATEGORY_SPA_COSMETOLOGY = "Spa & Cosmetology";

/** Gyms, personal trainers, group classes, yoga and pilates studios. */
export const BUSINESS_CATEGORY_FITNESS = "Fitness";

/** Coaches and specialists who sell consultation sessions as the main offer. */
export const BUSINESS_CATEGORY_CONSULTATIONS = "Consultations";

/** Candles, crafts, apparel, art, and other maker goods. */
export const BUSINESS_CATEGORY_HANDMADE = "Handmade";

/** Florists and bouquet shops. */
export const BUSINESS_CATEGORY_FLOWERS = "Flowers";

/** Jewelry stores and jewelers (ready-made or custom). */
export const BUSINESS_CATEGORY_JEWELRY = "Jewelry";

/** Event planners, DJs, wedding and party vendors (non photo/video). */
export const BUSINESS_CATEGORY_EVENTS = "Events";

/** Event and studio photographers, videographers, and hybrid photo/video creators. */
export const BUSINESS_CATEGORY_PHOTOGRAPHY_VIDEO = "Photography & Video";

export const BUSINESS_CATEGORIES = [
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
] as const;

export type BusinessCategoryPreset = (typeof BUSINESS_CATEGORIES)[number];

export function isBusinessCategoryPreset(
  value: string,
): value is BusinessCategoryPreset {
  return (BUSINESS_CATEGORIES as readonly string[]).includes(value);
}
