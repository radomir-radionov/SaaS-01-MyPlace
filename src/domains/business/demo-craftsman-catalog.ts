import type {
  DemoProductSeed,
  DemoReviewSeed,
  DemoServiceSeed,
} from "@/domains/business/demo-catalog-types";

export const DEMO_CRAFTSMAN_SERVICES: DemoServiceSeed[] = [
  {
    name: "Beginner pottery class",
    description: "Two-hour intro wheel throwing for small groups.",
    price: "90",
    category: "Classes",
    averageRating: 4.9,
    reviewCount: 10,
  },
  {
    name: "Custom wood engraving",
    description: "Personalized text or motif on wood items.",
    price: "50",
    category: "Custom",
    averageRating: 4.8,
    reviewCount: 6,
  },
];

export const DEMO_CRAFTSMAN_PRODUCTS: DemoProductSeed[] = [
  {
    name: "Wooden cutting board",
    description: "Hand-finished oak board with juice groove.",
    price: "95",
    category: "Wood",
    averageRating: 4.9,
    reviewCount: 7,
  },
  {
    name: "Leather wallet",
    description: "Vegetable-tanned leather, card slots.",
    price: "75",
    category: "Leather",
    averageRating: 4.8,
    reviewCount: 5,
  },
  {
    name: "Ceramic mug set",
    description: "Two handmade mugs, matte glaze.",
    price: "65",
    category: "Ceramics",
    averageRating: 5,
    reviewCount: 4,
  },
  {
    name: "Woven basket",
    description: "Natural fiber storage basket.",
    price: "55",
    category: "Textiles",
    averageRating: 4.7,
    reviewCount: 3,
  },
];

export const DEMO_CRAFTSMAN_REVIEWS: DemoReviewSeed[] = [
  {
    rating: 5,
    comment: "Beautiful gifts — the cutting board is stunning.",
    authorName: "Hanna",
    submitterFingerprint: "seed-fp-demo-craftsman-1",
  },
  {
    rating: 5,
    comment: "Pottery class was relaxed and hands-on.",
    authorName: "Dzmitry",
    submitterFingerprint: "seed-fp-demo-craftsman-2",
  },
];
