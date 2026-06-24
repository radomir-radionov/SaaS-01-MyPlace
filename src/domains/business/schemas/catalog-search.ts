import { z } from "zod";

import { catalogCurrencySchema } from "@/domains/business/lib/catalog-currencies";

export const CATALOG_SEARCH_QUERY_MIN = 1;
export const CATALOG_SEARCH_QUERY_MAX = 120;

/** Home catalog browse/search page size (initial load and each “load more”). */
export const CATALOG_HOME_PAGE_SIZE = 40;

export const CATALOG_HOME_MAX_PAGE_SIZE = 40;

export const catalogPaginationQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(CATALOG_HOME_MAX_PAGE_SIZE)
    .optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export const catalogSearchKindValues = [
  "all",
  "businesses",
  "services",
  "products",
] as const;

export type CatalogSearchKind = (typeof catalogSearchKindValues)[number];

export const catalogSearchKindSchema = z.enum(catalogSearchKindValues);

/** URL `q` after trim; enforced in Route Handler. */
export const catalogSearchQueryParamSchema = z
  .string()
  .trim()
  .min(CATALOG_SEARCH_QUERY_MIN, "Query too short")
  .max(CATALOG_SEARCH_QUERY_MAX, "Query too long");

/** Optional business industry category filter (exact match, case-insensitive on server). */
export const catalogSearchCategoryParamSchema = z
  .string()
  .trim()
  .min(1)
  .max(80);

/** Optional location filter (matches city/locality from address, case-insensitive). */
export const catalogSearchLocationParamSchema = z
  .string()
  .trim()
  .min(1)
  .max(120);

export type CatalogSearchOptions = {
  kind?: CatalogSearchKind;
  category?: string[];
  location?: string[];
  limit?: number;
  offset?: number;
};

export type CatalogBrowseOptions = {
  kind?: CatalogSearchKind;
  category?: string[];
  location?: string[];
  limit?: number;
  offset?: number;
};

/** Public business row returned from catalog search (matches `BusinessPublic` + review stats). */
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
  averageRating: z.number().nullable(),
  reviewCount: z.number().int().min(0),
});

export const catalogSearchServiceHitSchema = z.object({
  service: z.object({
    id: z.number(),
    slug: z.string(),
    name: z.string(),
    description: z.string(),
    price: z.string(),
    currency: catalogCurrencySchema,
    category: z.string().nullable(),
    image: z.string().nullable(),
    images: z.array(z.string()),
    averageRating: z.number().nullable(),
    reviewCount: z.number().int().min(0),
  }),
  business: z.object({
    id: z.number(),
    slug: z.string(),
    name: z.string(),
    logo: z.string().nullable(),
  }),
});

export const catalogSearchProductHitSchema = z.object({
  product: z.object({
    id: z.number(),
    slug: z.string(),
    name: z.string(),
    description: z.string(),
    price: z.string(),
    currency: catalogCurrencySchema,
    category: z.string().nullable(),
    image: z.string().nullable(),
    images: z.array(z.string()),
    averageRating: z.number().nullable(),
    reviewCount: z.number().int().min(0),
  }),
  business: z.object({
    id: z.number(),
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

export const catalogFacetsResponseSchema = z.object({
  categories: z.array(z.string()),
  locations: z.array(z.string()),
  popularLocations: z.array(z.string()).max(3),
  /** Cities with enough businesses for indexable explore landing pages. */
  exploreCities: z.array(z.string()),
});

export const catalogPagesResponseSchema = catalogSearchResponseSchema;

export type CatalogSearchBusinessHit = z.infer<
  typeof catalogSearchBusinessHitSchema
>;
export type CatalogSearchServiceHit = z.infer<
  typeof catalogSearchServiceHitSchema
>;
export type CatalogSearchProductHit = z.infer<
  typeof catalogSearchProductHitSchema
>;
export type CatalogSearchResponse = z.infer<typeof catalogSearchResponseSchema>;
export type CatalogFacetsResponse = z.infer<typeof catalogFacetsResponseSchema>;
export type CatalogPagesResponse = z.infer<typeof catalogPagesResponseSchema>;
