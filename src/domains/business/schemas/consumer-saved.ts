import { z } from "zod";

import { parseCatalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";

const catalogItemKeySchema = z
  .string()
  .min(1)
  .max(64)
  .refine((key) => parseCatalogItemStorageKey(key) != null, {
    message: "Invalid catalog item key",
  });

const businessSlugSchema = z.string().trim().min(1).max(120);

export const consumerFavoriteKeysBodySchema = z.object({
  keys: z.array(catalogItemKeySchema).max(500),
});

export const consumerRequestKeysBodySchema = z.object({
  keys: z.array(catalogItemKeySchema).max(500),
  activeItemKey: catalogItemKeySchema.nullable().optional(),
});

export const consumerFollowSlugsBodySchema = z.object({
  slugs: z.array(businessSlugSchema).max(500),
});

export type ConsumerFavoriteKeysBody = z.infer<
  typeof consumerFavoriteKeysBodySchema
>;
export type ConsumerRequestKeysBody = z.infer<
  typeof consumerRequestKeysBodySchema
>;
export type ConsumerFollowSlugsBody = z.infer<
  typeof consumerFollowSlugsBodySchema
>;
