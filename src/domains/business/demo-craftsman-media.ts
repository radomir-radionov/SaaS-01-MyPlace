import type { DemoMediaConfig } from "@/domains/business/demo-catalog-types";

export const DEMO_CRAFTSMAN_MEDIA: DemoMediaConfig = {
  logo: "https://images.unsplash.com/photo-1452860606245-08befbf0d145?q=80&w=200&h=200&auto=format&fit=crop",
  banner:
    "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?q=80&w=2000&auto=format&fit=crop",
  mapCenter: { lat: 53.9089, lon: 27.5756 },
  areaLabel: "Frunzenski district",
  openingHours: [
    { label: "Mon - Fri", hours: "10:00 — 19:00" },
    { label: "Saturday", hours: "10:00 — 16:00" },
    { label: "Sunday", hours: "Closed", highlight: true },
  ],
  galleryImages: [
    "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1452860606245-08befbf0d145?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1610701596007-3a952b9b2dfa?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1586075010923-2dd457f0e0b0?q=80&w=400&h=400&auto=format&fit=crop",
  ],
  instagram: "oakandthreadminsk",
  telegram: "oakandthreadminsk",
  socialLinks: [
    {
      name: "Google",
      url: "https://maps.google.com/?q=Oak+Thread+Workshop+Frunze+Minsk",
    },
  ],
  serviceCategoryImages: {
    Classes:
      "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=400&h=400&auto=format&fit=crop",
    Custom:
      "https://images.unsplash.com/photo-1452860606245-08befbf0d145?q=80&w=400&h=400&auto=format&fit=crop",
  },
  productCategoryImages: {
    Wood: "https://images.unsplash.com/photo-1610701596007-3a952b9b2dfa?q=80&w=400&h=400&auto=format&fit=crop",
    Leather:
      "https://images.unsplash.com/photo-1627123424574-724758594e93?q=80&w=400&h=400&auto=format&fit=crop",
    Ceramics:
      "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=400&h=400&auto=format&fit=crop",
    Textiles:
      "https://images.unsplash.com/photo-1586075010923-2dd457f0e0b0?q=80&w=400&h=400&auto=format&fit=crop",
  },
};
