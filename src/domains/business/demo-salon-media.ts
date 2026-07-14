import type { DemoMediaConfig } from "@/domains/business/demo-catalog-types";

export const DEMO_SALON_MEDIA: DemoMediaConfig = {
  logo: "https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=200&h=200&auto=format&fit=crop",
  banner:
    "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=2000&auto=format&fit=crop",
  mapCenter: { lat: 53.9045, lon: 27.5615 },
  areaLabel: "Central Minsk",
  openingHours: [
    { label: "Tue - Fri", hours: "09:00 — 20:00" },
    { label: "Saturday", hours: "10:00 — 18:00" },
    { label: "Sunday", hours: "Closed", highlight: true },
  ],
  galleryImages: [
    "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1633681926022-84c23e8cb04d?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1521590832167-19bcbf4a41f2?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1519699047748-de8e457a634e?q=80&w=400&h=400&auto=format&fit=crop",
  ],
  instagram: "demosalonminsk",
  telegram: "demosalonminsk",
  socialLinks: [
    {
      name: "Google",
      url: "https://maps.google.com/?q=Demo+Salon+456+Oak+Ave+Minsk",
    },
  ],
  serviceCategoryImages: {
    Hair: "https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=400&h=400&auto=format&fit=crop",
  },
  productCategoryImages: {
    Retail:
      "https://images.unsplash.com/photo-1522338242992-e1a54906a8da?q=80&w=400&h=400&auto=format&fit=crop",
  },
};
