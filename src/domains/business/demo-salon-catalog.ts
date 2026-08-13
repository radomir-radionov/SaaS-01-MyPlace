import type {
  DemoProductSeed,
  DemoServiceSeed
} from "@/domains/business/demo-catalog-types";

const salonServiceImg = {
  haircut:
    "https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=800&auto=format&fit=crop",
  color:
    "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=800&auto=format&fit=crop",
  colorChair:
    "https://images.unsplash.com/photo-1562322140-8baeececf3df?q=80&w=800&auto=format&fit=crop",
  colorFinish:
    "https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?q=80&w=800&auto=format&fit=crop",
  blowout:
    "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?q=80&w=800&auto=format&fit=crop"
} as const;

const salonProductImg =
  "https://images.unsplash.com/photo-1522338242992-e1a54906a8da?q=80&w=800&auto=format&fit=crop";

export const DEMO_SALON_SERVICES: DemoServiceSeed[] = [
  {
    name: "Haircut",
    description: "Cut and light styling.",
    price: "45",
    category: "Hair",
    image: salonServiceImg.haircut
  },
  {
    name: "Color treatment",
    description: "Full color or partial highlights.",
    price: "120",
    compareAtPrice: "150",
    category: "Hair",
    image: salonServiceImg.color,
    images: [
      salonServiceImg.color,
      salonServiceImg.colorChair,
      salonServiceImg.colorFinish,
    ],
  },
  {
    name: "Blowout & styling",
    description: "Wash, blow-dry, and finish.",
    price: "30",
    category: "Hair",
    image: salonServiceImg.blowout
  }
];

export const DEMO_SALON_PRODUCTS: DemoProductSeed[] = [
  {
    name: "Styling paste",
    description: "Matte finish, travel size.",
    price: "28",
    category: "Retail",
    image: salonProductImg
  },
  {
    name: "Travel shampoo",
    description: "Sulfate-free, 100 ml.",
    price: "16",
    compareAtPrice: "22",
    category: "Retail",
    image: salonProductImg
  }
];

