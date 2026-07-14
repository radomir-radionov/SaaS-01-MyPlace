import type { DemoMediaConfig } from "@/domains/business/demo-catalog-types";

export const DEMO_TATTOO_MEDIA: DemoMediaConfig = {
  logo: "https://images.unsplash.com/photo-1590246814883-48416bd6a989?q=80&w=200&h=200&auto=format&fit=crop",
  banner:
    "https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?q=80&w=2000&auto=format&fit=crop",
  mapCenter: { lat: 53.8986, lon: 27.5549 },
  areaLabel: "Kastryčnickaja district",
  openingHours: [
    { label: "Wed - Fri", hours: "12:00 — 20:00" },
    { label: "Saturday", hours: "11:00 — 19:00" },
    { label: "Sun - Tue", hours: "Closed", highlight: true },
  ],
  galleryImages: [
    "https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1590246814883-48416bd6a989?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1598371839698-5c5bb00b9c98?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1560707303-4e980ce876ad?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1613451814472-47bfc7262f53?q=80&w=400&h=400&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?q=80&w=400&h=400&auto=format&fit=crop",
  ],
  instagram: "minskinkstudio",
  telegram: "minskinkstudio",
  socialLinks: [
    {
      name: "Google",
      url: "https://maps.google.com/?q=Minsk+Ink+Studio+Kastrycnickaja+Minsk",
    },
  ],
  serviceCategoryImages: {
    Tattoos:
      "https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?q=80&w=400&h=400&auto=format&fit=crop",
    Piercing:
      "https://images.unsplash.com/photo-1598371839698-5c5bb00b9c98?q=80&w=400&h=400&auto=format&fit=crop",
  },
  productCategoryImages: {
    Aftercare:
      "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?q=80&w=400&h=400&auto=format&fit=crop",
    Gifts:
      "https://images.unsplash.com/photo-1513885535751-8b1f9a7c2a2c?q=80&w=400&h=400&auto=format&fit=crop",
  },
};
