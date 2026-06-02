/**
 * Unsplash URLs from niche---global-business-network (1) prototype.
 * Used when demo-cafe rows in Supabase have null media columns.
 */
export const DEMO_CAFE_MEDIA = {
  logo: "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?q=80&w=200&h=200&auto=format&fit=crop",
  banner:
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=2000&auto=format&fit=crop",
  /** Shoreditch / London — matches demo “Artisan Lane” positioning */
  mapCenter: { lat: 51.5236, lon: -0.083 },
  areaLabel: "Central Artisan District",
  openingHours: [
    { label: "Mon - Fri", hours: "08:00 — 18:00" },
    { label: "Saturday", hours: "09:00 — 20:00" },
    { label: "Sunday", hours: "Closed", highlight: true },
  ],
  galleryImages: [
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1511920170033-f8396924c348?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1442512595331-e89e73853f31?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1498804103079-a6351b050096?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1459755486867-b55449bb39ff?q=80&w=400&h=400&auto=format&fit=crop",
  ],
  introVideoUrl: "https://www.youtube.com/watch?v=CmCIZ_aUAeQ",
  introVideoDuration: "01:24",
  introVideoTitle: "The Roastery Experience",
  instagram: "democafe",
  telegram: "democafe",
  socialLinks: [
    {
      name: "Google",
      url: "https://maps.google.com/?q=Demo+Cafe+123+Main+St",
    },
  ],
  serviceCategoryImages: {
    Beverages:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop",
    Food: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&h=400&auto=format&fit=crop",
    Bookings:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=400&h=400&auto=format&fit=crop",
    Consulting:
      "https://images.unsplash.com/photo-1541167760496-162955ed8a9f?q=80&w=400&h=400&auto=format&fit=crop",
    Events:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=400&h=400&auto=format&fit=crop",
  },
  productCategoryImages: {
    Coffee:
      "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?q=80&w=400&h=400&auto=format&fit=crop",
    Retail:
      "https://images.unsplash.com/photo-1517701604599-bb29b565090c?q=80&w=400&h=400&auto=format&fit=crop",
    Merch:
      "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?q=80&w=400&h=400&auto=format&fit=crop",
    Equipment:
      "https://images.unsplash.com/photo-1497935586351-567a9c3a6b8e?q=80&w=400&h=400&auto=format&fit=crop",
    Pantry:
      "https://images.unsplash.com/photo-1558961363-fa8ccf64f83f?q=80&w=400&h=400&auto=format&fit=crop",
  },
} as const;

export type DemoCafeCatalogItem = {
  name: string;
  image: string | null;
  images?: string[];
  category?: string | null;
};

function serviceImageForCategory(category: string | null | undefined): string {
  const key = category as keyof typeof DEMO_CAFE_MEDIA.serviceCategoryImages;
  return (
    DEMO_CAFE_MEDIA.serviceCategoryImages[key] ??
    DEMO_CAFE_MEDIA.serviceCategoryImages.Beverages
  );
}

function productImageForCategory(category: string | null | undefined): string {
  const key = category as keyof typeof DEMO_CAFE_MEDIA.productCategoryImages;
  return (
    DEMO_CAFE_MEDIA.productCategoryImages[key] ??
    DEMO_CAFE_MEDIA.productCategoryImages.Coffee
  );
}

export function applyDemoCafeServiceImage<T extends DemoCafeCatalogItem>(
  businessSlug: string | undefined,
  item: T,
): T {
  if (businessSlug !== "demo-cafe" || item.image) return item;
  const image = serviceImageForCategory(item.category);
  return { ...item, image, images: item.images?.length ? item.images : [image] };
}

export function applyDemoCafeProductImage<T extends DemoCafeCatalogItem>(
  businessSlug: string | undefined,
  item: T,
): T {
  if (businessSlug !== "demo-cafe" || item.image) return item;
  const image = productImageForCategory(item.category);
  return { ...item, image, images: item.images?.length ? item.images : [image] };
}
