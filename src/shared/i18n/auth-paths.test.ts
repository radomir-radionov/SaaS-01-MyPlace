import { describe, expect, test } from "vitest";

import {
  resolveAuthRedirectTarget,
  sanitizeNextPath,
} from "@/shared/i18n/auth-paths";

describe("resolveAuthRedirectTarget", () => {
  test("uses a safe next path for the default locale", () => {
    expect(resolveAuthRedirectTarget("/profile", "en")).toBe("/profile");
  });

  test("normalizes a safe next path to the current locale", () => {
    expect(resolveAuthRedirectTarget("/ru/profile", "en")).toBe("/profile");
    expect(resolveAuthRedirectTarget("/profile", "ru")).toBe("/ru/profile");
  });

  test("falls back to locale home for unsafe next values", () => {
    expect(resolveAuthRedirectTarget("https://evil.test", "en")).toBe("/");
    expect(resolveAuthRedirectTarget("//evil.test", "ru")).toBe("/ru");
    expect(resolveAuthRedirectTarget(null, "ru")).toBe("/ru");
  });

  test("strips OAuth one-time params from safe destinations", () => {
    expect(resolveAuthRedirectTarget("/profile?code=abc&state=xyz&tab=security", "en")).toBe(
      "/profile?tab=security",
    );
  });
});

describe("sanitizeNextPath", () => {
  test("rejects external and protocol-relative destinations", () => {
    expect(sanitizeNextPath("https://evil.test", "en")).toBeNull();
    expect(sanitizeNextPath("//evil.test", "en")).toBeNull();
  });
});
