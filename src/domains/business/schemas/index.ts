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
  password: string;
  description: string;
  category: string;
  address: string;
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

export type BusinessPublic = Omit<Business, "password">;

export function toBusinessPublic(business: Business): BusinessPublic {
  const { password: _omit, ...rest } = business;
  return rest;
}

export type Service = {
  id: number;
  businessId: number;
  name: string;
  description: string;
  price: string;
  currency: CatalogCurrencyCode;
  category: string | null;
  image: string | null;
  active: boolean;
  sortOrder: number;
  averageRating: number | null;
  reviewCount: number;
};

export type Product = {
  id: number;
  businessId: number;
  name: string;
  description: string;
  price: string;
  currency: CatalogCurrencyCode;
  category: string | null;
  image: string | null;
  active: boolean;
  sortOrder: number;
  averageRating: number | null;
  reviewCount: number;
};

export type Review = {
  id: number;
  businessId: number;
  rating: number;
  comment: string;
  authorName: string | null;
  submitterFingerprint: string;
  createdAt: Date;
};

export const insertBusinessSchema = z.object({
  slug: z.string(),
  name: z.string(),
  email: z.string().email(),
  password: z.string(),
  description: z.string(),
  category: z.string(),
  address: z.string(),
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

export const insertServiceSchema = z.object({
  businessId: z.number().int(),
  name: z.string(),
  description: z.string(),
  price: priceField,
  currency: catalogCurrencySchema.optional(),
  category: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export type InsertService = z.infer<typeof insertServiceSchema>;

export const insertProductSchema = z.object({
  businessId: z.number().int(),
  name: z.string(),
  description: z.string(),
  price: priceField,
  currency: catalogCurrencySchema.optional(),
  category: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export type InsertProduct = z.infer<typeof insertProductSchema>;

export const catalogReorderBodySchema = z.object({
  kind: z.enum(["service", "product"]),
  category: z.string().nullable(),
  orderedIds: z.array(z.number().int().positive()).min(1),
});

export type CatalogReorderBody = z.infer<typeof catalogReorderBodySchema>;

/** Client/API payload for creating a review (fingerprint is set server-side). */
export const createReviewBodySchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(1).max(2000),
  authorName: z
    .union([z.string().max(120), z.null()])
    .optional()
    .transform((v) => {
      if (v == null || v === undefined) return null;
      const t = v.trim();
      return t.length ? t : null;
    }),
});

export type CreateReviewBody = z.infer<typeof createReviewBodySchema>;

export type ReviewPublic = Omit<Review, "submitterFingerprint">;

export const reviewSortValues = ["newest", "highest", "lowest"] as const;
export type ReviewSort = (typeof reviewSortValues)[number];

export * from "./owned-business";
export * from "./catalog-search";
