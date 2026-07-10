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
  currency: CatalogCurrencyCode;
  category: string | null;
  image: string | null;
  images: string[];
  status: CatalogItemStatus;
  sortOrder: number;
  averageRating: number | null;
  reviewCount: number;
};

export type Product = {
  id: number;
  businessId: number;
  slug: string;
  name: string;
  description: string;
  price: string;
  currency: CatalogCurrencyCode;
  category: string | null;
  image: string | null;
  images: string[];
  status: CatalogItemStatus;
  sortOrder: number;
  averageRating: number | null;
  reviewCount: number;
};

export type Review = {
  id: number;
  businessId: number;
  itemKind: "service" | "product" | null;
  itemId: number | null;
  rating: number;
  comment: string;
  imageUrls: string[];
  authorName: string | null;
  authorUserId: string | null;
  submitterFingerprint: string;
  ownerReply: string | null;
  ownerRepliedAt: Date | null;
  createdAt: Date;
};

export const BUSINESS_DESCRIPTION_MAX_LENGTH = 400;
export const CATALOG_ITEM_DESCRIPTION_MAX_LENGTH = 400;

export const insertBusinessSchema = z.object({
  slug: z.string(),
  name: z.string(),
  email: z.string().email(),
  password: z.string(),
  description: z.string().trim().max(BUSINESS_DESCRIPTION_MAX_LENGTH),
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
const catalogImagesField = z.array(z.string().trim().min(1)).max(6);

export const insertServiceSchema = z.object({
  businessId: z.number().int(),
  slug: z.string().trim().min(1).max(48).optional(),
  name: z.string(),
  description: z.string().trim().max(CATALOG_ITEM_DESCRIPTION_MAX_LENGTH),
  price: priceField,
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

export const REVIEW_COMMENT_MAX_LENGTH = 360;
export const REVIEW_COMMENT_MIN_LENGTH = 10;
export const REVIEW_IMAGE_MAX_COUNT = 4;
export const REVIEW_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const reviewItemKindValues = ["service", "product"] as const;
export type ReviewItemKind = (typeof reviewItemKindValues)[number];
export const reviewItemKindSchema = z.enum(reviewItemKindValues);

const reviewImageUrlsField = z
  .array(z.string().trim().url().min(1))
  .max(REVIEW_IMAGE_MAX_COUNT)
  .transform((urls) =>
    urls.filter((url, index, list) => list.indexOf(url) === index),
  );

/** Client/API payload for creating a review (fingerprint is set server-side). */
export const createReviewBodySchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(REVIEW_COMMENT_MIN_LENGTH)
    .max(REVIEW_COMMENT_MAX_LENGTH),
  imageUrls: reviewImageUrlsField.optional().default([]),
  itemKind: reviewItemKindSchema.optional().nullable(),
  itemId: z.number().int().positive().optional().nullable(),
  authorName: z
    .union([z.string().max(120), z.null()])
    .optional()
    .transform((v) => {
      if (v == null || v === undefined) return null;
      const t = v.trim();
      return t.length ? t : null;
    }),
}).superRefine((value, ctx) => {
  const hasKind = value.itemKind != null;
  const hasId = value.itemId != null;
  if (hasKind !== hasId) {
    if (!hasKind) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["itemKind"],
        message: "itemKind is required when itemId is provided",
      });
    }
    if (!hasId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["itemId"],
        message: "itemId is required when itemKind is provided",
      });
    }
  }
});

export type CreateReviewBody = z.infer<typeof createReviewBodySchema>;

export const updateReviewBodySchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(REVIEW_COMMENT_MIN_LENGTH)
    .max(REVIEW_COMMENT_MAX_LENGTH),
  imageUrls: reviewImageUrlsField.optional().default([]),
});

export type UpdateReviewBody = z.infer<typeof updateReviewBodySchema>;

export const REVIEW_OWNER_REPLY_MAX_LENGTH = 1000;
export const REVIEW_OWNER_REPLY_MIN_LENGTH = 1;

export const replyToReviewBodySchema = z.object({
  reply: z
    .string()
    .trim()
    .min(REVIEW_OWNER_REPLY_MIN_LENGTH)
    .max(REVIEW_OWNER_REPLY_MAX_LENGTH),
});

export type ReplyToReviewBody = z.infer<typeof replyToReviewBodySchema>;

export type ReviewPublic = Omit<Review, "submitterFingerprint">;

export const reviewSortValues = ["newest", "highest", "lowest"] as const;
export type ReviewSort = (typeof reviewSortValues)[number];

export * from "./owned-business";
export * from "./catalog-search";
export * from "./catalog-items";
export * from "./maps";
