import { z } from "zod";

import { routing } from "@/shared/i18n/routing";

const localeEnum = z.enum(
  routing.locales as unknown as [string, ...string[]],
);

const profileNameField = z.string().trim().min(1, "Name is required").max(120);

const signUpBase = z.object({
  name: profileNameField,
  email: z.string().email(),
  password: z.string().min(8),
  locale: localeEnum,
});

/** `client` = buy/browse; `owner` = sell services & products (listing owner). */
export const signUpSchema = signUpBase.extend({
  accountKind: z.enum(["client", "owner"]),
  acceptedPrivacyPolicy: z.literal(true, {
    errorMap: () => ({ message: "Privacy consent is required" }),
  }),
  acceptedTermsOfService: z.literal(true, {
    errorMap: () => ({ message: "Terms of service acceptance is required" }),
  }),
  /** Hidden honeypot — must stay empty for real users. */
  companyWebsite: z.string().optional(),
  formToken: z.string().min(1, "Invalid form submission"),
  /** Cloudflare Turnstile token when bot protection is enabled. */
  turnstileToken: z.string().optional(),
});

export type SignUpRequestBody = z.infer<typeof signUpSchema>;

export const signInPasswordSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  turnstileToken: z.string().optional(),
});

export const signInGoogleSchema = z.object({
  locale: localeEnum,
  next: z.string().optional(),
  acceptedPrivacyPolicy: z.literal(true).optional(),
  acceptedTermsOfService: z.literal(true).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
  locale: localeEnum,
  turnstileToken: z.string().optional(),
});

export const updatePasswordSchema = z.object({
  password: z.string().min(8),
});

export const privacyConsentSchema = z.object({
  acceptedPrivacyPolicy: z.literal(true, {
    errorMap: () => ({ message: "Privacy consent is required" }),
  }),
});
