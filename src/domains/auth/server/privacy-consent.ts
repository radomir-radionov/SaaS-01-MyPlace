import { PRIVACY_POLICY_VERSION } from "@/domains/marketing/lib/legal";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

export { PRIVACY_POLICY_VERSION };

export const PRIVACY_CONSENT_PENDING_COOKIE = "myplace_privacy_consent_pending";
export const PRIVACY_CONSENT_COOKIE_MAX_AGE_SECONDS = 300;

export type PrivacyConsentRecord = Readonly<{
  version: string;
  consentedAt: string;
}>;

export type PendingPrivacyConsentCookie = Readonly<{
  version: string;
  consentedAt: string;
}>;

const demoPrivacyConsent = new Map<string, PrivacyConsentRecord>();

export function serializePendingPrivacyConsent(
  record: PendingPrivacyConsentCookie,
): string {
  return JSON.stringify(record);
}

export function parsePendingPrivacyConsent(
  value: string | undefined,
): PendingPrivacyConsentCookie | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<PendingPrivacyConsentCookie>;
    if (
      typeof parsed.version === "string" &&
      parsed.version.length > 0 &&
      typeof parsed.consentedAt === "string" &&
      parsed.consentedAt.length > 0
    ) {
      return { version: parsed.version, consentedAt: parsed.consentedAt };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getPrivacyConsent(
  userId: string,
): Promise<PrivacyConsentRecord | null> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoPrivacyConsent.get(userId) ?? null;
  }

  const { data, error } = await sb
    .from("profiles")
    .select("privacy_policy_version, privacy_consented_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data?.privacy_policy_version || !data.privacy_consented_at) return null;

  return {
    version: data.privacy_policy_version,
    consentedAt: data.privacy_consented_at,
  };
}

export async function recordPrivacyConsent(
  userId: string,
  input: PrivacyConsentRecord = {
    version: PRIVACY_POLICY_VERSION,
    consentedAt: new Date().toISOString(),
  },
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    demoPrivacyConsent.set(userId, input);
    return;
  }

  const { error } = await sb
    .from("profiles")
    .update({
      privacy_policy_version: input.version,
      privacy_consented_at: input.consentedAt,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}

export function userNeedsPrivacyConsent(
  consent: PrivacyConsentRecord | null,
): boolean {
  if (!consent) return true;
  return consent.version !== PRIVACY_POLICY_VERSION;
}

const NEW_USER_WINDOW_MS = 10 * 60 * 1000;

export function isRecentlyCreatedAuthUser(createdAt: string | undefined): boolean {
  if (!createdAt) return false;
  const createdMs = Date.parse(createdAt);
  if (Number.isNaN(createdMs)) return false;
  return Date.now() - createdMs <= NEW_USER_WINDOW_MS;
}
