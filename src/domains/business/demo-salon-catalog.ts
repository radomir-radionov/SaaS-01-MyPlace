import type {
  DemoProductSeed,
  DemoReviewSeed,
  DemoServiceSeed,
} from "@/domains/business/demo-catalog-types";

export const DEMO_SALON_SERVICES: DemoServiceSeed[] = [
  {
    name: "Haircut",
    description: "Cut and light styling.",
    price: "45",
    category: "Hair",
    averageRating: 4.9,
    reviewCount: 18,
  },
  {
    name: "Color treatment",
    description: "Full color or partial highlights.",
    price: "150",
    category: "Hair",
    averageRating: 4.7,
    reviewCount: 12,
  },
  {
    name: "Blowout & styling",
    description: "Wash, blow-dry, and finish.",
    price: "30",
    category: "Hair",
    averageRating: 4.8,
    reviewCount: 9,
  },
];

export const DEMO_SALON_PRODUCTS: DemoProductSeed[] = [
  {
    name: "Styling paste",
    description: "Matte finish, travel size.",
    price: "28",
    category: "Retail",
  },
  {
    name: "Travel shampoo",
    description: "Sulfate-free, 100 ml.",
    price: "22",
    category: "Retail",
  },
];

export const DEMO_SALON_REVIEWS: DemoReviewSeed[] = [
  {
    rating: 5,
    comment: "Best cut I've had in years.",
    authorName: "Sam",
    submitterFingerprint: "seed-fp-demo-salon-1",
  },
  {
    rating: 4,
    comment: "Great color and friendly stylists.",
    authorName: "Nina",
    submitterFingerprint: "seed-fp-demo-salon-2",
  },
  {
    rating: 5,
    comment: "Quick blowout before an event — perfect.",
    authorName: "Kate",
    submitterFingerprint: "seed-fp-demo-salon-3",
  },
];
