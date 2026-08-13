import { describe, expect, test } from "vitest";

import {
  hasSupabaseAuthCookies,
  isProtectedPath,
  legacyShellRedirectPath,
  nextParamToAppHref,
  parseLocalePathname,
  resolveAuthRedirectTarget,
  sanitizeNextPath,
  signedInShouldLeaveAuthSurface,
  stripOAuthParamsFromRelativePath,
  withLocalePrefix,
} from "@/shared/i18n/auth-paths";

describe("resolveAuthRedirectTarget", () => {
  test("uses a safe next path for the default locale", () => {
    expect(resolveAuthRedirectTarget("/profile", "ru")).toBe("/profile");
  });

  test("normalizes a safe next path to the current locale", () => {
    expect(resolveAuthRedirectTarget("/en/profile", "ru")).toBe("/profile");
    expect(resolveAuthRedirectTarget("/profile", "en")).toBe("/en/profile");
  });

  test("falls back to locale home for unsafe next values", () => {
    expect(resolveAuthRedirectTarget("https://evil.test", "ru")).toBe("/");
    expect(resolveAuthRedirectTarget("//evil.test", "en")).toBe("/en");
    expect(resolveAuthRedirectTarget(null, "en")).toBe("/en");
  });

  test("strips OAuth one-time params from safe destinations", () => {
    expect(resolveAuthRedirectTarget("/profile?code=abc&state=xyz&tab=security", "ru")).toBe(
      "/profile?tab=security",
    );
  });
});

describe("isProtectedPath", () => {
  test("requires session for account and seller routes", () => {
    expect(isProtectedPath("/profile")).toBe(true);
    expect(isProtectedPath("/your-page")).toBe(true);
    expect(isProtectedPath("/support-inbox")).toBe(true);
    expect(isProtectedPath("/pages")).toBe(true);
    expect(isProtectedPath("/pages/demo-salon")).toBe(true);
  });

  test("keeps public browse shell routes open", () => {
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/about")).toBe(false);
    expect(isProtectedPath("/monetization")).toBe(false);
    expect(isProtectedPath("/settings")).toBe(false);
    expect(isProtectedPath("/help")).toBe(false);
    expect(isProtectedPath("/help/faq")).toBe(false);
    expect(isProtectedPath("/help/contact")).toBe(false);
    expect(isProtectedPath("/business/demo-salon")).toBe(false);
    // Archived consumer routes are not session-gated (pages removed)
    expect(isProtectedPath("/cart")).toBe(false);
    expect(isProtectedPath("/favorites")).toBe(false);
    expect(isProtectedPath("/following")).toBe(false);
    expect(isProtectedPath("/requests")).toBe(false);
  });
});

describe("sanitizeNextPath", () => {
  test("rejects external and protocol-relative destinations", () => {
    expect(sanitizeNextPath("https://evil.test", "en")).toBeNull();
    expect(sanitizeNextPath("//evil.test", "en")).toBeNull();
  });

  test("accepts safe relative paths", () => {
    expect(sanitizeNextPath("/profile", "ru")).toBe("/profile");
    expect(sanitizeNextPath("/profile", "en")).toBe("/en/profile");
  });
});

describe("parseLocalePathname", () => {
  test("parses default and prefixed locales", () => {
    expect(parseLocalePathname("/")).toEqual({
      locale: "ru",
      pathWithoutLocale: "/",
    });
    expect(parseLocalePathname("/en/profile")).toEqual({
      locale: "en",
      pathWithoutLocale: "/profile",
    });
  });
});

describe("withLocalePrefix", () => {
  test("omits prefix for default locale", () => {
    expect(withLocalePrefix("ru", "/profile")).toBe("/profile");
    expect(withLocalePrefix("en", "/profile")).toBe("/en/profile");
  });
});

describe("legacyShellRedirectPath", () => {
  test("maps old dashboard URLs", () => {
    expect(legacyShellRedirectPath("/dashboard")).toBe("/");
    expect(legacyShellRedirectPath("/dashboard/settings")).toBe("/settings");
    expect(legacyShellRedirectPath("/profile")).toBe("/profile");
  });
});

describe("hasSupabaseAuthCookies", () => {
  test("detects auth-token cookie names", () => {
    expect(
      hasSupabaseAuthCookies({
        cookies: { getAll: () => [{ name: "sb-auth-token" }] },
      }),
    ).toBe(true);
    expect(
      hasSupabaseAuthCookies({
        cookies: { getAll: () => [{ name: "other" }] },
      }),
    ).toBe(false);
  });
});

describe("signedInShouldLeaveAuthSurface", () => {
  test("flags auth surfaces except reset-password", () => {
    expect(signedInShouldLeaveAuthSurface("/sign-in")).toBe(true);
    expect(signedInShouldLeaveAuthSurface("/sign-up")).toBe(true);
    expect(signedInShouldLeaveAuthSurface("/auth/reset-password")).toBe(false);
  });
});

describe("nextParamToAppHref", () => {
  test("strips locale prefix from next param", () => {
    expect(nextParamToAppHref("/en/profile")).toBe("/profile");
    expect(nextParamToAppHref("/profile?tab=security")).toBe(
      "/profile?tab=security",
    );
  });
});

describe("stripOAuthParamsFromRelativePath", () => {
  test("removes OAuth params from relative paths", () => {
    expect(
      stripOAuthParamsFromRelativePath("/profile?code=abc&state=xyz&tab=1"),
    ).toBe("/profile?tab=1");
  });

  test("returns original path when URL parsing fails", () => {
    const malformed = "http://[::1";
    expect(stripOAuthParamsFromRelativePath(malformed)).toBe(malformed);
  });

});

describe("resolveAuthRedirectTarget edge cases", () => {
  test("handles malformed next via sanitize", () => {
    expect(resolveAuthRedirectTarget("not-a-path", "ru")).toBe("/");
  });
});
