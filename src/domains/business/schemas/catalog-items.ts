import { z } from "zod";

/** Shared list query for `GET /api/products` and `GET /api/services`. */
export const catalogItemsByBusinessQuerySchema = z.object({
  businessId: z.coerce.number().int().positive(),
  limit: z.coerce.number().int().min(1).max(40).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export type CatalogItemsByBusinessQuery = z.infer<
  typeof catalogItemsByBusinessQuerySchema
>;
