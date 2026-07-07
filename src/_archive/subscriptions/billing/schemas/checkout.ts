import { z } from "zod";

import { billingPeriods } from "@/domains/billing/types";

export const createCheckoutSessionSchema = z.object({
  period: z.enum(billingPeriods),
  locale: z.enum(["en", "ru"]).default("en"),
});

export type CreateCheckoutSessionInput = z.infer<
  typeof createCheckoutSessionSchema
>;
