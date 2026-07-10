import { afterEach, describe, expect, test, vi } from "vitest";

import { isTurnstileClientEnabled } from "@/shared/lib/abuse/turnstile-client";

describe("isTurnstileClientEnabled", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("skips in development even when a site key is set", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    expect(isTurnstileClientEnabled()).toBe(false);
  });

  test("requires an explicit public enable flag in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_ENABLED", "true");
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    expect(isTurnstileClientEnabled()).toBe(true);
  });

  test("enforces in production when a site key is set", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    expect(isTurnstileClientEnabled()).toBe(true);
  });

  test("skips in production without a site key", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
    expect(isTurnstileClientEnabled()).toBe(false);
  });
});
