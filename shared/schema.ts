import type {
  Business as PrismaBusiness,
  Good as PrismaGood,
  Review as PrismaReview,
  Service as PrismaService,
} from "@prisma/client";
import { z } from "zod";

export type SocialLink = { name: string; url: string };

/** API shape: JSON prices as strings (matches prior Drizzle/pg behavior). */
export type Business = Omit<PrismaBusiness, "socialLinks"> & {
  socialLinks: SocialLink[] | null;
};

export type Service = Omit<PrismaService, "price"> & { price: string };
export type Good = Omit<PrismaGood, "price"> & { price: string };
export type Review = PrismaReview;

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
});

export type InsertBusiness = z.infer<typeof insertBusinessSchema>;

const priceField = z.union([z.string(), z.number()]);

export const insertServiceSchema = z.object({
  businessId: z.number().int(),
  name: z.string(),
  description: z.string(),
  duration: z.number().int(),
  price: priceField,
  category: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

export type InsertService = z.infer<typeof insertServiceSchema>;

export const insertGoodSchema = z.object({
  businessId: z.number().int(),
  name: z.string(),
  description: z.string(),
  price: priceField,
  category: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

export type InsertGood = z.infer<typeof insertGoodSchema>;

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

export const reviewSortValues = ["newest", "highest"] as const;
export type ReviewSort = (typeof reviewSortValues)[number];
