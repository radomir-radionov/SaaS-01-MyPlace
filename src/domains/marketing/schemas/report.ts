import { z } from "zod";

export const contentReportReasonSchema = z.enum([
  "spam",
  "fraud",
  "illegal",
  "harassment",
  "other",
]);

export type ContentReportReason = z.infer<typeof contentReportReasonSchema>;

export const contentReportTargetTypeSchema = z.enum([
  "product",
  "service",
  "user",
  "message",
  "business_profile",
]);

export type ContentReportTargetType = z.infer<
  typeof contentReportTargetTypeSchema
>;

/** Unique reporters required before auto pending/ban. */
export const CONTENT_REPORT_AUTO_ACTION_THRESHOLD = 3;

export const ALREADY_REPORTED_ERROR = "Already reported";
export const CANNOT_REPORT_SELF_ERROR = "Cannot report yourself";
export const PRODUCT_NOT_FOUND_ERROR = "Product not found";
export const SERVICE_NOT_FOUND_ERROR = "Service not found";
export const USER_NOT_FOUND_ERROR = "User not found";

const reportTargetBase = z.object({
  reason: contentReportReasonSchema,
  details: z.string().trim().max(2000).optional(),
  locale: z.string().max(8).optional(),
});

export const reportMessageTargetSchema = reportTargetBase.extend({
  targetType: z.literal("message"),
  conversationId: z.string().uuid(),
  messageId: z.number().int().positive(),
});

export const reportBusinessProfileTargetSchema = reportTargetBase.extend({
  targetType: z.literal("business_profile"),
  businessSlug: z.string().trim().min(1).max(120),
});

export const reportProductTargetSchema = reportTargetBase.extend({
  targetType: z.literal("product"),
  itemId: z.number().int().positive(),
});

export const reportServiceTargetSchema = reportTargetBase.extend({
  targetType: z.literal("service"),
  itemId: z.number().int().positive(),
});

export const reportUserTargetSchema = reportTargetBase.extend({
  targetType: z.literal("user"),
  userId: z.string().uuid(),
  conversationId: z.string().uuid(),
});

export const contentReportBodySchema = z.discriminatedUnion("targetType", [
  reportMessageTargetSchema,
  reportBusinessProfileTargetSchema,
  reportProductTargetSchema,
  reportServiceTargetSchema,
  reportUserTargetSchema,
]);

export type ContentReportBody = z.infer<typeof contentReportBodySchema>;

export type ContentReportTarget =
  | Omit<
      z.infer<typeof reportMessageTargetSchema>,
      "reason" | "details" | "locale"
    >
  | Omit<
      z.infer<typeof reportBusinessProfileTargetSchema>,
      "reason" | "details" | "locale"
    >
  | Omit<
      z.infer<typeof reportProductTargetSchema>,
      "reason" | "details" | "locale"
    >
  | Omit<
      z.infer<typeof reportServiceTargetSchema>,
      "reason" | "details" | "locale"
    >
  | Omit<
      z.infer<typeof reportUserTargetSchema>,
      "reason" | "details" | "locale"
    >;

export type ContentReportContext = Readonly<{
  targetType: ContentReportBody["targetType"];
  reason: ContentReportReason;
  targetId: string;
  targetLabel: string;
  conversationId?: string;
  messageId?: number;
  businessSlug?: string;
  itemId?: number;
  reportedUserId?: string;
  /** When reporting a message, also count toward this user (message author). */
  linkedUserId?: string;
  url: string;
  details?: string;
}>;
