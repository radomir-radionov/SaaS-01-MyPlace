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

describe("isProtectedPath", () => {
  test("requires session for account and seller routes", () => {
    expect(isProtectedPath("/profile")).toBe(true);
    expect(isProtectedPath("/cart")).toBe(true);
    expect(isProtectedPath("/favorites")).toBe(true);
    expect(isProtectedPath("/following")).toBe(true);
    expect(isProtectedPath("/your-page")).toBe(true);
    expect(isProtectedPath("/overview")).toBe(true);
    expect(isProtectedPath("/support-inbox")).toBe(true);
    expect(isProtectedPath("/pages")).toBe(true);
    expect(isProtectedPath("/pages/demo-salon")).toBe(true);
  });

  test("keeps public browse shell routes open", () => {
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/about")).toBe(false);
    expect(isProtectedPath("/pricing")).toBe(false);
    expect(isProtectedPath("/settings")).toBe(false);
    expect(isProtectedPath("/help")).toBe(false);
    expect(isProtectedPath("/help/faq")).toBe(false);
    expect(isProtectedPath("/help/contact")).toBe(false);
    expect(isProtectedPath("/requests")).toBe(false);
  });
});

describe("sanitizeNextPath", () => {
  test("rejects external and protocol-relative destinations", () => {
    expect(sanitizeNextPath("https://evil.test", "en")).toBeNull();
    expect(sanitizeNextPath("//evil.test", "en")).toBeNull();
  });

  test("accepts safe relative paths", () => {
    expect(sanitizeNextPath("/profile", "en")).toBe("/profile");
    expect(sanitizeNextPath("/profile", "ru")).toBe("/ru/profile");
  });
});

describe("parseLocalePathname", () => {
  test("parses default and prefixed locales", () => {
    expect(parseLocalePathname("/")).toEqual({
      locale: "en",
      pathWithoutLocale: "/",
    });
    expect(parseLocalePathname("/ru/profile")).toEqual({
      locale: "ru",
      pathWithoutLocale: "/profile",
    });
  });
});

describe("withLocalePrefix", () => {
  test("omits prefix for default locale", () => {
    expect(withLocalePrefix("en", "/profile")).toBe("/profile");
    expect(withLocalePrefix("ru", "/profile")).toBe("/ru/profile");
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
    expect(nextParamToAppHref("/ru/profile")).toBe("/profile");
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
    expect(resolveAuthRedirectTarget("not-a-path", "en")).toBe("/");
  });
});
