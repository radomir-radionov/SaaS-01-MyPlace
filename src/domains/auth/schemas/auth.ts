import { z } from "zod";

import { routing } from "@/shared/i18n/routing";

const localeEnum = z.enum(
  routing.locales as unknown as [string, ...string[]],
);

const defaultBusinessMemberRoleEnum = z.enum(["editor", "viewer"]);

export const signInPasswordSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  locale: localeEnum,
  /** Used when someone adds this account to a business (editor vs viewer). */
  defaultBusinessMemberRole: defaultBusinessMemberRoleEnum,
});

export const signInGoogleSchema = z.object({
  locale: localeEnum,
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
  locale: localeEnum,
});

export const updatePasswordSchema = z.object({
  password: z.string().min(8),
});
