import {
  pgTable,
  text,
  serial,
  integer,
  decimal,
  boolean,
  jsonb,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export type SocialLink = { name: string; url: string };

export const businesses = pgTable("businesses", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  address: text("address").notNull(),
  phone: text("phone").notNull(),
  businessHours: text("business_hours"),
  logo: text("logo"),
  banner: text("banner"),
  instagram: text("instagram"),
  telegram: text("telegram"),
  socialLinks: jsonb("social_links").$type<SocialLink[]>(),
});

export const insertBusinessSchema = createInsertSchema(businesses).omit({
  id: true,
});

export type InsertBusiness = z.infer<typeof insertBusinessSchema>;
export type Business = typeof businesses.$inferSelect;

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull(),
  duration: integer("duration").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  category: text("category"),
  image: text("image"),
  active: boolean("active").notNull().default(true),
});

export const insertServiceSchema = createInsertSchema(services).omit({
  id: true,
});

export type InsertService = z.infer<typeof insertServiceSchema>;
export type Service = typeof services.$inferSelect;

export const goods = pgTable("goods", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id").notNull().references(() => businesses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  category: text("category"),
  image: text("image"),
  active: boolean("active").notNull().default(true),
});

export const insertGoodSchema = createInsertSchema(goods).omit({
  id: true,
});

export type InsertGood = z.infer<typeof insertGoodSchema>;
export type Good = typeof goods.$inferSelect;

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  businessId: integer("business_id")
    .notNull()
    .references(() => businesses.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
  authorName: text("author_name"),
  submitterFingerprint: text("submitter_fingerprint").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .defaultNow()
    .notNull(),
});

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

export type Review = typeof reviews.$inferSelect;
export type ReviewPublic = Omit<Review, "submitterFingerprint">;

export const reviewSortValues = ["newest", "highest"] as const;
export type ReviewSort = (typeof reviewSortValues)[number];
