import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const cookieGet = vi.fn();
const cookieSet = vi.fn();
const cookieDelete = vi.fn();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: cookieGet,
    set: cookieSet,
    delete: cookieDelete,
  }),
}));

import {
  TURNSTILE_FAILED_ERROR,
  TURNSTILE_NOT_CONFIGURED_ERROR,
} from "@/shared/lib/abuse/turnstile-constants";
import {
  assertTurnstileToken,
  shouldEnforceTurnstile,
} from "@/shared/lib/abuse/turnstile";
import { createHumanSessionToken } from "@/shared/lib/abuse/human-session";

describe("turnstile", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    cookieGet.mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test("skips when TURNSTILE_ENABLED=false", async () => {
    vi.stubEnv("TURNSTILE_ENABLED", "false");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");

    expect(shouldEnforceTurnstile()).toBe(false);
    await expect(
      assertTurnstileToken(
        new Request("https://myplace.test/api/auth/sign-in-password", {
          method: "POST",
        }),
        undefined,
      ),
    ).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("skips in development even when a secret is set", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "secret");

    expect(shouldEnforceTurnstile()).toBe(false);
    await expect(
      assertTurnstileToken(
        new Request("https://myplace.test/api/auth/sign-in-password", {
          method: "POST",
        }),
        undefined,
      ),
    ).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("fails closed in production without secret", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");

    const response = await assertTurnstileToken(
      new Request("https://myplace.test/api/auth/sign-up", { method: "POST" }),
      "token",
    );

    expect(response?.status).toBe(503);
    await expect(response?.json()).resolves.toEqual({
      error: TURNSTILE_NOT_CONFIGURED_ERROR,
    });
  });

  test("rejects missing token when enforcement is on", async () => {
    vi.stubEnv("TURNSTILE_ENABLED", "true");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");

    const response = await assertTurnstileToken(
      new Request("https://myplace.test/api/auth/sign-in-password", {
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.10" },
      }),
      "   ",
    );

    expect(response?.status).toBe(400);
    await expect(response?.json()).resolves.toEqual({
      error: TURNSTILE_FAILED_ERROR,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("skips siteverify when a valid human-session cookie exists", async () => {
    vi.stubEnv("TURNSTILE_ENABLED", "true");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");
    cookieGet.mockReturnValue({
      value: createHumanSessionToken(),
    });

    await expect(
      assertTurnstileToken(
        new Request("https://myplace.test/api/auth/sign-in-password", {
          method: "POST",
          headers: { "x-forwarded-for": "203.0.113.10" },
        }),
        undefined,
      ),
    ).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("accepts valid siteverify success and marks human session", async () => {
    vi.stubEnv("TURNSTILE_ENABLED", "true");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ success: true }), { status: 200 }),
    );

    const response = await assertTurnstileToken(
      new Request("https://myplace.test/api/auth/sign-in-password", {
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.10" },
      }),
      "valid-token",
    );

    expect(response).toBeNull();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(cookieSet).toHaveBeenCalled();
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toMatchObject({
      secret: "test-secret",
      response: "valid-token",
    });
    expect(JSON.parse(String(init.body))).not.toHaveProperty("remoteip");
  });

  test("rejects siteverify failure", async () => {
    vi.stubEnv("TURNSTILE_ENABLED", "true");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          "error-codes": ["timeout-or-duplicate"],
        }),
        { status: 200 },
      ),
    );

    const response = await assertTurnstileToken(
      new Request("https://myplace.test/api/auth/forgot-password", {
        method: "POST",
      }),
      "stale-token",
    );

    expect(response?.status).toBe(400);
    await expect(response?.json()).resolves.toEqual({
      error: TURNSTILE_FAILED_ERROR,
    });
    expect(cookieDelete).toHaveBeenCalled();
  });
});
