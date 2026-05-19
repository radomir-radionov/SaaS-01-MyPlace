import { z } from "zod";

import { subscriptionTierSchema } from "@/domains/auth/schemas/user-profile";

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(120).optional(),
    accountKind: z.enum(["client", "owner"]).optional(),
    subscriptionTier: subscriptionTierSchema.optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.accountKind !== undefined ||
      data.subscriptionTier !== undefined,
    {
      message: "At least one field is required",
    },
  );

export type UpdateProfileRequestBody = z.infer<typeof updateProfileSchema>;
