/** Default when a business has no category chosen yet. */
export const DEFAULT_BUSINESS_CATEGORY = "General";

/** Preset for owners who need a category not in the list. */
export const BUSINESS_CATEGORY_OTHER = "Other";

/**
 * Common business categories for discovery filters and owner onboarding.
 * Custom values from the database are merged in via {@link mergeBusinessCategories}.
 */
export const BUSINESS_CATEGORIES = [
  "General",
  "Other",
  "Beauty & Salon",
  "Hair Salon",
  "Barber",
  "Nails & Manicure",
  "Makeup & Lashes",
  "Spa & Wellness",
  "Massage Therapy",
  "Tattoo & Piercing",
  "Restaurant",
  "Cafe & Coffee",
  "Bakery & Pastry",
  "Bar & Nightlife",
  "Food Truck",
  "Catering",
  "Grocery & Market",
  "Medical & Dental",
  "Pharmacy",
  "Fitness & Gym",
  "Yoga & Pilates",
  "Nutrition & Diet",
  "Mental Health & Therapy",
  "Veterinary & Pets",
  "Home Cleaning",
  "Plumbing",
  "Electrical",
  "HVAC",
  "Landscaping & Lawn",
  "Moving & Storage",
  "Handyman",
  "Pest Control",
  "Painting & Decorating",
  "Roofing & Construction",
  "Auto Repair",
  "Car Wash & Detailing",
  "Tire & Oil Change",
  "Legal Services",
  "Accounting & Tax",
  "Business Consulting",
  "Marketing & Design",
  "Photography & Video",
  "Real Estate",
  "Insurance",
  "Translation & Interpretation",
  "Fashion & Apparel",
  "Jewelry",
  "Electronics",
  "Furniture & Home",
  "Gifts & Flowers",
  "Handmade & Crafts",
  "Art & Gallery",
  "Books & Stationery",
  "Pet Supplies",
  "Tutoring & Education",
  "Music Lessons",
  "Dance Studio",
  "Childcare & Kids Activities",
  "Event Planning",
  "DJ & Entertainment",
  "Wedding Services",
  "IT & Computer Repair",
  "Web & Software",
  "Hotel & Lodging",
  "Travel Agency",
] as const;

export type BusinessCategoryPreset = (typeof BUSINESS_CATEGORIES)[number];

/** Predefined categories plus any custom values already stored on businesses. */
export function mergeBusinessCategories(existing: string[] = []): string[] {
  const merged = new Set<string>(BUSINESS_CATEGORIES);
  for (const value of existing) {
    const trimmed = value.trim();
    if (trimmed) merged.add(trimmed);
  }
  return orderBusinessCategoriesForSelect([...merged]);
}

const compareCategoryLabels = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: "base" });

/** Alphabetical list with {@link BUSINESS_CATEGORY_OTHER} pinned last for pickers. */
export function orderBusinessCategoriesForSelect(categories: string[]): string[] {
  const hasOther = categories.includes(BUSINESS_CATEGORY_OTHER);
  const rest = categories.filter((c) => c !== BUSINESS_CATEGORY_OTHER);
  rest.sort(compareCategoryLabels);
  return hasOther ? [...rest, BUSINESS_CATEGORY_OTHER] : rest;
}

export function isBusinessCategoryPreset(
  value: string,
): value is BusinessCategoryPreset {
  return (BUSINESS_CATEGORIES as readonly string[]).includes(value);
}
