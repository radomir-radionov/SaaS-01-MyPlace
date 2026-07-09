import { afterEach, describe, expect, test, vi } from "vitest";

import { assertSameSiteOrigin } from "@/shared/lib/abuse/origin";

describe("assertSameSiteOrigin", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("allows missing origin headers in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    const request = new Request("https://myplace.test/api/auth/sign-up", {
      method: "POST",
    });
    expect(assertSameSiteOrigin(request)).toBe(true);
  });

  test("rejects mismatched origin in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://myplace.test");
    const request = new Request("https://myplace.test/api/auth/sign-up", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    expect(assertSameSiteOrigin(request)).toBe(false);
  });

  test("accepts matching origin in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://myplace.test");
    const request = new Request("https://myplace.test/api/auth/sign-up", {
      method: "POST",
      headers: { origin: "https://myplace.test" },
    });
    expect(assertSameSiteOrigin(request)).toBe(true);
  });
});
