import {
  BUSINESS_CATEGORY_BEAUTY,
  BUSINESS_CATEGORY_CONSULTATIONS,
  BUSINESS_CATEGORY_FITNESS,
  BUSINESS_CATEGORY_HANDMADE,
  BUSINESS_CATEGORY_FLOWERS,
  BUSINESS_CATEGORY_JEWELRY,
  BUSINESS_CATEGORY_EVENTS,
  BUSINESS_CATEGORY_PHOTOGRAPHY_VIDEO,
  BUSINESS_CATEGORY_SPA_COSMETOLOGY,
  BUSINESS_CATEGORY_OTHER,
  DEFAULT_BUSINESS_CATEGORY,
  isBusinessCategoryPreset,
} from "@/domains/business/business-category-presets";

/**
 * Former preset labels and common seed values → launch buckets.
 * Used for catalog filters, facets, and owner pickers (hide legacy noise).
 */
export const LEGACY_BUSINESS_CATEGORY_MAP: Readonly<Record<string, string>> = {
  Beauty: BUSINESS_CATEGORY_BEAUTY,
  "Beauty & Salon": BUSINESS_CATEGORY_BEAUTY,
  "Hair Salon": BUSINESS_CATEGORY_BEAUTY,
  Barber: BUSINESS_CATEGORY_BEAUTY,
  "Nails & Manicure": BUSINESS_CATEGORY_BEAUTY,
  "Makeup & Lashes": BUSINESS_CATEGORY_BEAUTY,
  "Spa & Wellness": BUSINESS_CATEGORY_SPA_COSMETOLOGY,
  "Massage Therapy": BUSINESS_CATEGORY_SPA_COSMETOLOGY,
  "Tattoo & Piercing": BUSINESS_CATEGORY_BEAUTY,
  "Handmade & Crafts": BUSINESS_CATEGORY_HANDMADE,
  "Candles & Home Decor": BUSINESS_CATEGORY_HANDMADE,
  "Gifts & Flowers": BUSINESS_CATEGORY_FLOWERS,
  "Flowers & Decor": BUSINESS_CATEGORY_FLOWERS,
  Jewelry: BUSINESS_CATEGORY_JEWELRY,
  "Fashion & Apparel": BUSINESS_CATEGORY_HANDMADE,
  "Art & Gallery": BUSINESS_CATEGORY_HANDMADE,
  "Beauty & Care": BUSINESS_CATEGORY_BEAUTY,
  "Handmade & Gifts": BUSINESS_CATEGORY_HANDMADE,
  Food: BUSINESS_CATEGORY_OTHER,
  Services: BUSINESS_CATEGORY_OTHER,
  Restaurant: BUSINESS_CATEGORY_OTHER,
  "Cafe & Coffee": BUSINESS_CATEGORY_OTHER,
  "Bakery & Pastry": BUSINESS_CATEGORY_OTHER,
  "Bar & Nightlife": BUSINESS_CATEGORY_OTHER,
  "Food Truck": BUSINESS_CATEGORY_OTHER,
  Catering: BUSINESS_CATEGORY_OTHER,
  "Grocery & Market": BUSINESS_CATEGORY_OTHER,
  "Medical & Dental": BUSINESS_CATEGORY_OTHER,
  Pharmacy: BUSINESS_CATEGORY_OTHER,
  "Fitness & Gym": BUSINESS_CATEGORY_FITNESS,
  "Yoga & Pilates": BUSINESS_CATEGORY_FITNESS,
  "Nutrition & Diet": BUSINESS_CATEGORY_OTHER,
  "Mental Health & Therapy": BUSINESS_CATEGORY_OTHER,
  "Veterinary & Pets": BUSINESS_CATEGORY_OTHER,
  "Home Cleaning": BUSINESS_CATEGORY_OTHER,
  Plumbing: BUSINESS_CATEGORY_OTHER,
  Electrical: BUSINESS_CATEGORY_OTHER,
  HVAC: BUSINESS_CATEGORY_OTHER,
  "Landscaping & Lawn": BUSINESS_CATEGORY_OTHER,
  "Moving & Storage": BUSINESS_CATEGORY_OTHER,
  Handyman: BUSINESS_CATEGORY_OTHER,
  "Pest Control": BUSINESS_CATEGORY_OTHER,
  "Painting & Decorating": BUSINESS_CATEGORY_OTHER,
  "Roofing & Construction": BUSINESS_CATEGORY_OTHER,
  "Auto Repair": BUSINESS_CATEGORY_OTHER,
  "Car Wash & Detailing": BUSINESS_CATEGORY_OTHER,
  "Tire & Oil Change": BUSINESS_CATEGORY_OTHER,
  "Legal Services": BUSINESS_CATEGORY_OTHER,
  "Accounting & Tax": BUSINESS_CATEGORY_OTHER,
  "Business Consulting": BUSINESS_CATEGORY_CONSULTATIONS,
  "Marketing & Design": BUSINESS_CATEGORY_OTHER,
  "Photography & Video": BUSINESS_CATEGORY_PHOTOGRAPHY_VIDEO,
  "Real Estate": BUSINESS_CATEGORY_OTHER,
  Insurance: BUSINESS_CATEGORY_OTHER,
  "Translation & Interpretation": BUSINESS_CATEGORY_OTHER,
  Electronics: BUSINESS_CATEGORY_OTHER,
  "Furniture & Home": BUSINESS_CATEGORY_OTHER,
  "Books & Stationery": BUSINESS_CATEGORY_OTHER,
  "Pet Supplies": BUSINESS_CATEGORY_OTHER,
  "Tutoring & Education": BUSINESS_CATEGORY_OTHER,
  "Music Lessons": BUSINESS_CATEGORY_OTHER,
  "Dance Studio": BUSINESS_CATEGORY_OTHER,
  "Childcare & Kids Activities": BUSINESS_CATEGORY_OTHER,
  "Event Planning": BUSINESS_CATEGORY_EVENTS,
  "DJ & Entertainment": BUSINESS_CATEGORY_EVENTS,
  "Wedding Services": BUSINESS_CATEGORY_EVENTS,
  "IT & Computer Repair": BUSINESS_CATEGORY_OTHER,
  "Web & Software": BUSINESS_CATEGORY_OTHER,
  "Hotel & Lodging": BUSINESS_CATEGORY_OTHER,
  "Travel Agency": BUSINESS_CATEGORY_OTHER,
};

export function isLegacyBusinessCategory(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed in LEGACY_BUSINESS_CATEGORY_MAP;
}

/** Maps presets, legacy labels, and custom text to a stable bucket for filters. */
export function canonicalizeBusinessCategory(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_BUSINESS_CATEGORY;
  if (isBusinessCategoryPreset(trimmed)) return trimmed;
  const legacy = LEGACY_BUSINESS_CATEGORY_MAP[trimmed];
  if (legacy) return legacy;
  return trimmed;
}
