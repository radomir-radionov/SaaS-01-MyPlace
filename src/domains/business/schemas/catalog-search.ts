import { z } from "zod";

export const CATALOG_SEARCH_QUERY_MIN = 2;
export const CATALOG_SEARCH_QUERY_MAX = 120;

/** URL `q` after trim; enforced in Route Handler. */
export const catalogSearchQueryParamSchema = z
  .string()
  .trim()
  .min(CATALOG_SEARCH_QUERY_MIN, "Query too short")
  .max(CATALOG_SEARCH_QUERY_MAX, "Query too long");

/** Public business row returned from catalog search (matches `BusinessPublic`). */
export const catalogSearchBusinessHitSchema = z.object({
  id: z.number(),
  slug: z.string(),
  name: z.string(),
  email: z.string(),
  description: z.string(),
  category: z.string(),
  address: z.string(),
  phone: z.string(),
  businessHours: z.string().nullable(),
  logo: z.string().nullable(),
  banner: z.string().nullable(),
  instagram: z.string().nullable(),
  telegram: z.string().nullable(),
  socialLinks: z
    .array(z.object({ name: z.string(), url: z.string() }))
    .nullable(),
});

export const catalogSearchServiceHitSchema = z.object({
  service: z.object({
    id: z.number(),
    name: z.string(),
    description: z.string(),
    price: z.string(),
    category: z.string().nullable(),
    image: z.string().nullable(),
  }),
  business: z.object({
    slug: z.string(),
    name: z.string(),
    logo: z.string().nullable(),
  }),
});

export const catalogSearchProductHitSchema = z.object({
  product: z.object({
    id: z.number(),
    name: z.string(),
    description: z.string(),
    price: z.string(),
    category: z.string().nullable(),
    image: z.string().nullable(),
  }),
  business: z.object({
    slug: z.string(),
    name: z.string(),
    logo: z.string().nullable(),
  }),
});

export const catalogSearchResponseSchema = z.object({
  businesses: z.array(catalogSearchBusinessHitSchema),
  services: z.array(catalogSearchServiceHitSchema),
  products: z.array(catalogSearchProductHitSchema),
});

export type CatalogSearchBusinessHit = z.infer<typeof catalogSearchBusinessHitSchema>;
export type CatalogSearchServiceHit = z.infer<typeof catalogSearchServiceHitSchema>;
export type CatalogSearchProductHit = z.infer<typeof catalogSearchProductHitSchema>;
export type CatalogSearchResponse = z.infer<typeof catalogSearchResponseSchema>;
