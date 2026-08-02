import type {
  DemoProductSeed,
  DemoServiceSeed
} from "@/domains/business/demo-catalog-types";

const tattooServiceImg = {
  small:
    "https://images.unsplash.com/photo-1611501275019-9b5cda994e8d?q=80&w=800&auto=format&fit=crop",
  custom:
    "https://images.unsplash.com/photo-1590246814883-48416bd6a989?q=80&w=800&auto=format&fit=crop",
  piercing:
    "https://images.unsplash.com/photo-1609501676725-71840f7472ce?q=80&w=800&auto=format&fit=crop"
} as const;

const tattooProductImg = {
  aftercare:
    "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?q=80&w=800&auto=format&fit=crop",
  gift:
    "https://images.unsplash.com/photo-1607083206868-4c4b24535a63?q=80&w=800&auto=format&fit=crop"
} as const;

export const DEMO_TATTOO_SERVICES: DemoServiceSeed[] = [
  {
    name: "Small tattoo",
    description: "Simple design up to 10 cm.",
    price: "180",
    category: "Tattoos",
    image: tattooServiceImg.small
  },
  {
    name: "Custom piece session",
    description: "Larger custom work, one session.",
    price: "450",
    category: "Tattoos",
    image: tattooServiceImg.custom
  },
  {
    name: "Ear piercing",
    description: "Sterile single or double lobe piercing.",
    price: "40",
    category: "Piercing",
    image: tattooServiceImg.piercing
  }
];

export const DEMO_TATTOO_PRODUCTS: DemoProductSeed[] = [
  {
    name: "Aftercare balm",
    description: "Fragrance-free healing balm, 30 ml.",
    price: "18",
    category: "Aftercare",
    image: tattooProductImg.aftercare
  },
  {
    name: "Gift card",
    description: "Redeem toward any session.",
    price: "100",
    category: "Gifts",
    image: tattooProductImg.gift
  }
];

