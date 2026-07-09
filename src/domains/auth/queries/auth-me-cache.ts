import type { AuthMeResponse } from "@/domains/auth/types/auth-me-response";
import type { PublicUser } from "@/domains/auth/types/public-user";

export function toAuthMeCacheValue(
  user: PublicUser | null,
  needsPrivacyConsent = false,
): AuthMeResponse {
  return { user, needsPrivacyConsent };
}

/** Normalizes legacy cache entries that stored `PublicUser` directly. */
export function normalizeAuthMeCache(
  data: unknown,
): AuthMeResponse | undefined {
  if (data === undefined) return undefined;
  if (data === null) return toAuthMeCacheValue(null);
  if (typeof data !== "object") return undefined;

  if ("user" in data) {
    const entry = data as AuthMeResponse;
    return {
      user: entry.user,
      needsPrivacyConsent: Boolean(entry.needsPrivacyConsent),
    };
  }

  if ("id" in data) {
    return toAuthMeCacheValue(data as PublicUser);
  }

  return undefined;
}
