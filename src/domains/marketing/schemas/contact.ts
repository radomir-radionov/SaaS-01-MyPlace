import { z } from "zod";

/** Client / multipart payload (email comes from the signed-in session). */
export const supportContactSubmitSchema = z.object({
  message: z.string().trim().min(10).max(5000),
  locale: z.string().max(8).optional(),
});

export type SupportContactSubmit = z.infer<typeof supportContactSubmitSchema>;

export type SupportContactBody = SupportContactSubmit & {
  email: string;
};
