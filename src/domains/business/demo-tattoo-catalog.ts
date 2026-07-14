import type {
  DemoProductSeed,
  DemoReviewSeed,
  DemoServiceSeed,
} from "@/domains/business/demo-catalog-types";

export const DEMO_TATTOO_SERVICES: DemoServiceSeed[] = [
  {
    name: "Small tattoo",
    description: "Simple design up to 10 cm.",
    price: "180",
    category: "Tattoos",
    averageRating: 4.9,
    reviewCount: 14,
  },
  {
    name: "Custom piece session",
    description: "Larger custom work, one session.",
    price: "450",
    category: "Tattoos",
    averageRating: 5,
    reviewCount: 8,
  },
  {
    name: "Ear piercing",
    description: "Sterile single or double lobe piercing.",
    price: "40",
    category: "Piercing",
    averageRating: 4.8,
    reviewCount: 11,
  },
];

export const DEMO_TATTOO_PRODUCTS: DemoProductSeed[] = [
  {
    name: "Aftercare balm",
    description: "Fragrance-free healing balm, 30 ml.",
    price: "18",
    category: "Aftercare",
  },
  {
    name: "Gift card",
    description: "Redeem toward any session.",
    price: "100",
    category: "Gifts",
  },
];

export const DEMO_TATTOO_REVIEWS: DemoReviewSeed[] = [
  {
    rating: 5,
    comment: "Incredible line work and a spotless studio.",
    authorName: "Alex",
    submitterFingerprint: "seed-fp-demo-tattoo-1",
  },
  {
    rating: 5,
    comment: "They walked me through the design step by step.",
    authorName: "Marta",
    submitterFingerprint: "seed-fp-demo-tattoo-2",
  },
];
