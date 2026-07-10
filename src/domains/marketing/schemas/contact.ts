import { z } from "zod";

import { turnstileTokenField } from "@/shared/lib/abuse/schemas";

/** Client / multipart payload (email comes from the signed-in session). */
export const supportContactSubmitSchema = z.object({
  message: z.string().trim().min(10).max(5000),
  locale: z.string().max(8).optional(),
  turnstileToken: turnstileTokenField,
});

export type SupportContactSubmit = z.infer<typeof supportContactSubmitSchema>;

export type SupportContactBody = SupportContactSubmit & {
  email: string;
};
