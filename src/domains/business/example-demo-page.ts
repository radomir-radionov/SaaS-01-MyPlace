import { DEMO_CAFE_MEDIA } from "@/domains/business/demo-cafe-media";

/** Public demo business used across marketing and dashboard previews. */
export const EXAMPLE_DEMO_PAGE = {
  slug: "demo-cafe",
  name: "Demo Cafe",
  logo: DEMO_CAFE_MEDIA.logo,
  banner: DEMO_CAFE_MEDIA.banner,
} as const;

export const EXAMPLE_DEMO_PAGE_SLUG = EXAMPLE_DEMO_PAGE.slug;
