import { z } from "zod";

import {
  catalogCurrencySchema,
  type CatalogCurrencyCode,
} from "@/domains/business/lib/catalog-currencies";

export type SocialLink = { name: string; url: string };

export type CatalogCategories = {
  services: string[];
  products: string[];
};

/** Row shape exposed by the API (camelCase). */
export type Business = {
  id: number;
  slug: string;
  name: string;
  email: string;
  description: string;
  category: string;
  address: string;
  mapLatitude: number | null;
  mapLongitude: number | null;
  phone: string;
  businessHours: string | null;
  logo: string | null;
  banner: string | null;
  instagram: string | null;
  telegram: string | null;
  socialLinks: SocialLink[] | null;
  catalogCategories: CatalogCategories | null;
  pageActive: boolean;
};

export type BusinessPublic = Business;

export function toBusinessPublic(business: Business): BusinessPublic {
  return business;
}

/** Catalog item lifecycle: pending moderation, public, blocked, or seller-hidden. */
export const catalogItemStatusSchema = z.enum([
  "pending",
  "active",
  "rejected",
  "hidden",
]);

export type CatalogItemStatus = z.infer<typeof catalogItemStatusSchema>;

export type Service = {
  id: number;
  businessId: number;
  slug: string;
  name: string;
  description: string;
  price: string;
  /** Original/was price when on sale; null when not on sale. */
  compareAtPrice: string | null;
  currency: CatalogCurrencyCode;
  category: string | null;
  image: string | null;
  images: string[];
  status: CatalogItemStatus;
  sortOrder: number;
};

export type Product = {
  id: number;
  businessId: number;
  slug: string;
  name: string;
  description: string;
  price: string;
  /** Original/was price when on sale; null when not on sale. */
  compareAtPrice: string | null;
  currency: CatalogCurrencyCode;
  category: string | null;
  image: string | null;
  images: string[];
  status: CatalogItemStatus;
  sortOrder: number;
};


export const BUSINESS_DESCRIPTION_MAX_LENGTH = 400;
export const CATALOG_ITEM_DESCRIPTION_MAX_LENGTH = 400;

export const insertBusinessSchema = z.object({
  slug: z.string(),
  name: z.string(),
  email: z.string().email(),
  description: z.string().trim().max(BUSINESS_DESCRIPTION_MAX_LENGTH),
  category: z.string(),
  address: z.string(),
  mapLatitude: z.number().min(-90).max(90).optional().nullable(),
  mapLongitude: z.number().min(-180).max(180).optional().nullable(),
  phone: z.string(),
  businessHours: z.string().optional().nullable(),
  logo: z.string().optional().nullable(),
  banner: z.string().optional().nullable(),
  instagram: z.string().optional().nullable(),
  telegram: z.string().optional().nullable(),
  socialLinks: z
    .array(z.object({ name: z.string(), url: z.string() }))
    .optional()
    .nullable(),
  catalogCategories: z
    .object({
      services: z.array(z.string()),
      products: z.array(z.string()),
    })
    .optional()
    .nullable(),
});

export type InsertBusiness = z.infer<typeof insertBusinessSchema>;

const priceField = z.union([z.string(), z.number()]);
const compareAtPriceField = z.union([z.string(), z.number()]).nullable().optional();
const catalogImagesField = z.array(z.string().trim().min(1)).max(6);

export const insertServiceSchema = z.object({
  businessId: z.number().int(),
  slug: z.string().trim().min(1).max(48).optional(),
  name: z.string(),
  description: z.string().trim().max(CATALOG_ITEM_DESCRIPTION_MAX_LENGTH),
  price: priceField,
  compareAtPrice: compareAtPriceField,
  currency: catalogCurrencySchema.optional(),
  category: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  images: catalogImagesField.optional(),
  /** Seller intent only: `hidden` or republish as `active` (server may coerce to `pending`). */
  status: z.enum(["active", "hidden"]).optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export type InsertService = z.infer<typeof insertServiceSchema>;

export const insertProductSchema = z.object({
  businessId: z.number().int(),
  slug: z.string().trim().min(1).max(48).optional(),
  name: z.string(),
  description: z.string().trim().max(CATALOG_ITEM_DESCRIPTION_MAX_LENGTH),
  price: priceField,
  compareAtPrice: compareAtPriceField,
  currency: catalogCurrencySchema.optional(),
  category: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  images: catalogImagesField.optional(),
  /** Seller intent only: `hidden` or republish as `active` (server may coerce to `pending`). */
  status: z.enum(["active", "hidden"]).optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export type InsertProduct = z.infer<typeof insertProductSchema>;

export const catalogReorderBodySchema = z.object({
  kind: z.enum(["service", "product"]),
  category: z.string().nullable(),
  orderedIds: z.array(z.number().int().positive()).min(1),
});

export type CatalogReorderBody = z.infer<typeof catalogReorderBodySchema>;


export * from "./owned-business";
export * from "./catalog-search";
export * from "./catalog-items";
export * from "./maps";
