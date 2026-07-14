import type {
  DemoProductSeed,
  DemoReviewSeed,
  DemoServiceSeed,
} from "@/domains/business/demo-catalog-types";

const craftsmanServiceImg = {
  pottery:
    "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=800&auto=format&fit=crop",
  engraving:
    "https://images.unsplash.com/photo-1452860606245-08befbf0d145?q=80&w=800&auto=format&fit=crop",
} as const;

const craftsmanProductImg = {
  board:
    "https://images.unsplash.com/photo-1610701596007-3a952b9b2dfa?q=80&w=800&auto=format&fit=crop",
  wallet:
    "https://images.unsplash.com/photo-1627123424574-724758594e93?q=80&w=800&auto=format&fit=crop",
  mugs:
    "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?q=80&w=800&auto=format&fit=crop",
  basket:
    "https://images.unsplash.com/photo-1586075010923-2dd457f0e0b0?q=80&w=800&auto=format&fit=crop",
} as const;

export const DEMO_CRAFTSMAN_SERVICES: DemoServiceSeed[] = [
  {
    name: "Beginner pottery class",
    description: "Two-hour intro wheel throwing for small groups.",
    price: "90",
    category: "Classes",
    image: craftsmanServiceImg.pottery,
    averageRating: 4.9,
    reviewCount: 10,
  },
  {
    name: "Custom wood engraving",
    description: "Personalized text or motif on wood items.",
    price: "50",
    category: "Custom",
    image: craftsmanServiceImg.engraving,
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
    image: craftsmanProductImg.board,
    averageRating: 4.9,
    reviewCount: 7,
  },
  {
    name: "Leather wallet",
    description: "Vegetable-tanned leather, card slots.",
    price: "75",
    category: "Leather",
    image: craftsmanProductImg.wallet,
    averageRating: 4.8,
    reviewCount: 5,
  },
  {
    name: "Ceramic mug set",
    description: "Two handmade mugs, matte glaze.",
    price: "65",
    category: "Ceramics",
    image: craftsmanProductImg.mugs,
    averageRating: 5,
    reviewCount: 4,
  },
  {
    name: "Woven basket",
    description: "Natural fiber storage basket.",
    price: "55",
    category: "Textiles",
    image: craftsmanProductImg.basket,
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
