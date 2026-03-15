import { pgTable, text, serial, integer, decimal, boolean, jsonb } from "drizzle-orm/pg-core";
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
