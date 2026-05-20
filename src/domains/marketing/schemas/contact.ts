import { z } from "zod";

export const supportContactBodySchema = z.object({
  email: z.string().trim().email().max(320),
  message: z.string().trim().min(10).max(5000),
  locale: z.string().max(8).optional(),
});

export type SupportContactBody = z.infer<typeof supportContactBodySchema>;
