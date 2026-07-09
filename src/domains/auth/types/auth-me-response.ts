import type { PublicUser } from "@/domains/auth/types/public-user";

export type AuthMeResponse = Readonly<{
  user: PublicUser | null;
  needsPrivacyConsent: boolean;
}>;
