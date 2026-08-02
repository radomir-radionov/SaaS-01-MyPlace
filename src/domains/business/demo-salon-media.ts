import type { DemoMediaConfig } from "@/domains/business/demo-catalog-types";

const DEMO_SALON_GALLERY_IMAGES = [
  "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1633681926022-84c23e8cb04d?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1521590832167-19bcbf4a41f2?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1519699047748-de8e457a634e?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1562322140-8baeececf3df?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1527796830451-896841dca211?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1605497788044-598018e1e726?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1516975080664-ed2fc6c32956?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1503950228165-030896000785?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1620335254520-574bf221039e?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1560867253-15adbd9f4cf9?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1585747860715-e8f7ef88a47a?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1610994063735-f929797ba074?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1634449571010-14989ede4c48?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1595475669458-9599b2a87082?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1522338242992-e1a54906a8da?q=80&w=400&h=400&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?q=80&w=400&h=400&auto=format&fit=crop",
] as const;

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
  galleryImages: [...DEMO_SALON_GALLERY_IMAGES],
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
