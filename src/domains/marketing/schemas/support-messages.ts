import { z } from "zod";

export const supportMessageCategorySchema = z.enum(["contact", "report"]);

export const supportMessagesListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  category: supportMessageCategorySchema.optional(),
  unreadOnly: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((value) => value === "true" || value === "1"),
});

export type SupportMessagesListQuery = z.infer<
  typeof supportMessagesListQuerySchema
>;

export const supportMessageIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type SupportMessageDto = {
  id: number;
  email: string;
  message: string;
  userId: string | null;
  locale: string | null;
  category: "contact" | "report" | string;
  reportContext: unknown | null;
  attachments: unknown;
  createdAt: string;
  readAt: string | null;
};
