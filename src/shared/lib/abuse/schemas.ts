import { z } from "zod";

/** Cloudflare Turnstile token when bot protection is enabled. */
export const turnstileTokenField = z.string().optional();
