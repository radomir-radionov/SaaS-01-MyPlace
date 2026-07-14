import type {
  DemoProductSeed,
  DemoReviewSeed,
  DemoServiceSeed,
} from "@/domains/business/demo-catalog-types";

const salonServiceImg = {
  haircut:
    "https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=800&auto=format&fit=crop",
  color:
    "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=800&auto=format&fit=crop",
  blowout:
    "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?q=80&w=800&auto=format&fit=crop",
} as const;

const salonProductImg =
  "https://images.unsplash.com/photo-1522338242992-e1a54906a8da?q=80&w=800&auto=format&fit=crop";

export const DEMO_SALON_SERVICES: DemoServiceSeed[] = [
  {
    name: "Haircut",
    description: "Cut and light styling.",
    price: "45",
    category: "Hair",
    image: salonServiceImg.haircut,
    averageRating: 4.9,
    reviewCount: 18,
  },
  {
    name: "Color treatment",
    description: "Full color or partial highlights.",
    price: "150",
    category: "Hair",
    image: salonServiceImg.color,
    averageRating: 4.7,
    reviewCount: 12,
  },
  {
    name: "Blowout & styling",
    description: "Wash, blow-dry, and finish.",
    price: "30",
    category: "Hair",
    image: salonServiceImg.blowout,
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
    image: salonProductImg,
  },
  {
    name: "Travel shampoo",
    description: "Sulfate-free, 100 ml.",
    price: "22",
    category: "Retail",
    image: salonProductImg,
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
