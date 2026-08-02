import type {
  DemoProductSeed,
  DemoServiceSeed,
} from "@/domains/business/demo-catalog-types";
import {
  DEMO_CRAFTSMAN_PRODUCTS,
  DEMO_CRAFTSMAN_SERVICES,
} from "@/domains/business/demo-craftsman-catalog";
import { DEMO_CRAFTSMAN_MEDIA } from "@/domains/business/demo-craftsman-media";
import {
  DEMO_SALON_PRODUCTS,
  DEMO_SALON_SERVICES,
} from "@/domains/business/demo-salon-catalog";
import { DEMO_SALON_MEDIA } from "@/domains/business/demo-salon-media";
import type { DemoMediaConfig } from "@/domains/business/demo-catalog-types";
import {
  BUSINESS_CATEGORY_BEAUTY,
  BUSINESS_CATEGORY_HANDMADE,
} from "@/domains/business/business-category-presets";
import {
  DEMO_TATTOO_PRODUCTS,
  DEMO_TATTOO_SERVICES,
} from "@/domains/business/demo-tattoo-catalog";
import { DEMO_TATTOO_MEDIA } from "@/domains/business/demo-tattoo-media";

export type DemoSlug = "demo-salon" | "demo-tattoo" | "demo-craftsman";

export const SHARED_DEMO_SLUGS = new Set<DemoSlug>([
  "demo-salon",
  "demo-tattoo",
  "demo-craftsman",
]);

export type DemoBusinessSeed = {
  slug: DemoSlug;
  /** English display name for shared demo pages. */
  name: string;
  /** Russian display name for shared demo pages. */
  nameRu: string;
  email: string;
  description: string;
  category: string;
  address: string;
  phone: string;
  businessHours: string;
  media: DemoMediaConfig;
  services: DemoServiceSeed[];
  products: DemoProductSeed[];
};

export const DEMO_BUSINESS_REGISTRY: DemoBusinessSeed[] = [
  {
    slug: "demo-salon",
    name: "Demo Salon",
    nameRu: "Демо-салон",
    email: "salon@example.test",
    description:
      "Hair and beauty studio for cuts, color, and styling in a relaxed neighborhood setting.",
    category: BUSINESS_CATEGORY_BEAUTY,
    address: "456 Oak Ave, Minsk, Belarus",
    phone: "+375 17 200-10-00",
    businessHours: "Tue–Sat 9:00–20:00",
    media: DEMO_SALON_MEDIA,
    services: DEMO_SALON_SERVICES,
    products: DEMO_SALON_PRODUCTS,
  },
  {
    slug: "demo-tattoo",
    name: "Minsk Ink Studio",
    nameRu: "Студия Minsk Ink",
    email: "tattoo@example.test",
    description:
      "Custom tattoos and piercings with a focus on clean lines and client comfort.",
    category: BUSINESS_CATEGORY_BEAUTY,
    address: "vulica Kastryčnickaja 12, Minsk, Belarus",
    phone: "+375 17 200-10-03",
    businessHours: "Wed–Sat 12:00–20:00",
    media: DEMO_TATTOO_MEDIA,
    services: DEMO_TATTOO_SERVICES,
    products: DEMO_TATTOO_PRODUCTS,
  },
  {
    slug: "demo-craftsman",
    name: "Oak & Thread Workshop",
    nameRu: "Мастерская «Дуб и Нить»",
    email: "craftsman@example.test",
    description:
      "Handmade wood, leather, and ceramics from a local maker studio in Minsk.",
    category: BUSINESS_CATEGORY_HANDMADE,
    address: "vulica Frunze 8, Minsk, Belarus",
    phone: "+375 17 200-10-04",
    businessHours: "Mon–Sat 10:00–19:00",
    media: DEMO_CRAFTSMAN_MEDIA,
    services: DEMO_CRAFTSMAN_SERVICES,
    products: DEMO_CRAFTSMAN_PRODUCTS,
  },
];

export const EXAMPLE_DEMO_PAGE_SLUG: DemoSlug = "demo-salon";

/** Demo cards shown on `/pages` — only Demo Salon in the menu. */
export const EXAMPLE_DEMO_PAGES = DEMO_BUSINESS_REGISTRY.filter(
  (demo) => demo.slug === EXAMPLE_DEMO_PAGE_SLUG,
).map((demo) => ({
  slug: demo.slug,
  name: demo.name,
  logo: demo.media.logo,
  banner: demo.media.banner,
  category: demo.category,
}));

export function isSharedDemoPageSlug(slug: string): slug is DemoSlug {
  return SHARED_DEMO_SLUGS.has(slug as DemoSlug);
}

export function getDemoBusinessSeed(slug: string): DemoBusinessSeed | null {
  return DEMO_BUSINESS_REGISTRY.find((demo) => demo.slug === slug) ?? null;
}

export function getDemoMedia(slug: string): DemoMediaConfig | null {
  return getDemoBusinessSeed(slug)?.media ?? null;
}
