import { afterEach, describe, expect, test, vi } from "vitest";

import {
  isTurnstileClientEnabled,
  shouldShowTurnstileWidget,
} from "@/shared/lib/abuse/turnstile-client";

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

describe("shouldShowTurnstileWidget", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.stubGlobal("document", undefined);
  });

  test("hides widget when human-session UI cookie is present", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    vi.stubGlobal("document", {
      cookie: "mp_hv_ui=1; other=1",
    });
    expect(shouldShowTurnstileWidget()).toBe(false);
  });

  test("shows widget when enabled and no human-session cookie", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "site-key");
    vi.stubGlobal("document", { cookie: "" });
    expect(shouldShowTurnstileWidget()).toBe(true);
  });
});
