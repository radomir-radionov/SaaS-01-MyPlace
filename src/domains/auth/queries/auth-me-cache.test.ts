import { describe, expect, test } from "vitest";

import {
  normalizeAuthMeCache,
  toAuthMeCacheValue,
} from "@/domains/auth/queries/auth-me-cache";

const user = {
  id: "user-1",
  email: "user@example.com",
  user_metadata: {},
  created_at: "2026-01-01T00:00:00.000Z",
  role: "client" as const,
  status: "active" as const,
};

describe("auth-me-cache", () => {
  test("toAuthMeCacheValue wraps user and consent flag", () => {
    expect(toAuthMeCacheValue(user, true)).toEqual({
      user,
      needsPrivacyConsent: true,
    });
  });

  test("normalizeAuthMeCache reads AuthMeResponse entries", () => {
    expect(
      normalizeAuthMeCache({ user, needsPrivacyConsent: false }),
    ).toEqual({
      user,
      needsPrivacyConsent: false,
    });
  });

  test("normalizeAuthMeCache upgrades legacy PublicUser cache entries", () => {
    expect(normalizeAuthMeCache(user)).toEqual({
      user,
      needsPrivacyConsent: false,
    });
  });

  test("normalizeAuthMeCache maps null to signed-out state", () => {
    expect(normalizeAuthMeCache(null)).toEqual({
      user: null,
      needsPrivacyConsent: false,
    });
  });
});
