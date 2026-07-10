import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import {
  enforceForgotPasswordAbuseGuards,
  enforceSignInAbuseGuards,
  enforceSignUpAbuseGuards,
} from "@/shared/lib/abuse/auth-abuse-guards";
import {
  createFormTimingTokenAt,
  MIN_FORM_SUBMIT_MS,
} from "@/shared/lib/abuse/form-timing";

const rateLimitMocks = vi.hoisted(() => ({
  enforceRateLimits: vi.fn(),
}));

vi.mock("@/shared/lib/abuse/rate-limit", () => ({
  enforceRateLimits: rateLimitMocks.enforceRateLimits,
}));

vi.mock("@/shared/lib/abuse/turnstile", () => ({
  assertTurnstileToken: vi.fn(async () => null),
}));

function signUpRequest() {
  return new Request("https://myplace.test/api/auth/sign-up", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "203.0.113.10",
    },
  });
}

describe("auth abuse guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rateLimitMocks.enforceRateLimits.mockResolvedValue(true);
    // Force rate limits on without flipping NODE_ENV to production
    // (production also enables same-site Origin checks).
    vi.stubEnv("AUTH_RATE_LIMIT_ENABLED", "true");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("returns fake success when honeypot is filled", async () => {
    const response = await enforceSignUpAbuseGuards(signUpRequest(), {
      email: "bot@example.com",
      companyWebsite: "https://spam.test",
      formToken: createFormTimingTokenAt(Date.now() - MIN_FORM_SUBMIT_MS - 100),
    });

    expect(response?.status).toBe(200);
    await expect(response?.json()).resolves.toEqual({
      ok: true,
      hasSession: false,
    });
    expect(rateLimitMocks.enforceRateLimits).not.toHaveBeenCalled();
  });

  test("rejects sign-up when form token is too new", async () => {
    const response = await enforceSignUpAbuseGuards(signUpRequest(), {
      email: "user@example.com",
      formToken: createFormTimingTokenAt(Date.now()),
    });

    expect(response?.status).toBe(400);
    expect(rateLimitMocks.enforceRateLimits).not.toHaveBeenCalled();
  });

  test("returns 429 when sign-up rate limit is exceeded", async () => {
    rateLimitMocks.enforceRateLimits.mockResolvedValue(false);
    const response = await enforceSignUpAbuseGuards(signUpRequest(), {
      email: "user@example.com",
      formToken: createFormTimingTokenAt(Date.now() - MIN_FORM_SUBMIT_MS - 100),
    });

    expect(response?.status).toBe(429);
  });

  test("skips auth rate limits in local development", async () => {
    vi.stubEnv("AUTH_RATE_LIMIT_ENABLED", "false");
    rateLimitMocks.enforceRateLimits.mockResolvedValue(false);

    const response = await enforceSignUpAbuseGuards(signUpRequest(), {
      email: "user@example.com",
      formToken: createFormTimingTokenAt(Date.now() - MIN_FORM_SUBMIT_MS - 100),
    });

    expect(response).toBeNull();
    expect(rateLimitMocks.enforceRateLimits).not.toHaveBeenCalled();
  });

  test("returns 429 when forgot-password rate limit is exceeded", async () => {
    rateLimitMocks.enforceRateLimits.mockResolvedValue(false);
    const response = await enforceForgotPasswordAbuseGuards(
      new Request("https://myplace.test/api/auth/forgot-password", {
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.10" },
      }),
      "user@example.com",
    );

    expect(response?.status).toBe(429);
  });

  test("returns 429 when sign-in rate limit is exceeded", async () => {
    rateLimitMocks.enforceRateLimits.mockResolvedValue(false);
    const response = await enforceSignInAbuseGuards(
      new Request("https://myplace.test/api/auth/sign-in-password", {
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.10" },
      }),
    );

    expect(response?.status).toBe(429);
  });
});
