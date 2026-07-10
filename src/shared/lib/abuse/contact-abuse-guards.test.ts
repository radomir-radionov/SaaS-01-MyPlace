import { describe, expect, test, vi } from "vitest";

const { enforceRateLimitsMock, assertTurnstileTokenMock, assertSameSiteOriginMock } =
  vi.hoisted(() => ({
    enforceRateLimitsMock: vi.fn(),
    assertTurnstileTokenMock: vi.fn(),
    assertSameSiteOriginMock: vi.fn(),
  }));

vi.mock("@/shared/lib/abuse/rate-limit", () => ({
  enforceRateLimits: enforceRateLimitsMock,
}));

vi.mock("@/shared/lib/abuse/turnstile", () => ({
  assertTurnstileToken: assertTurnstileTokenMock,
}));

vi.mock("@/shared/lib/abuse/origin", () => ({
  assertSameSiteOrigin: assertSameSiteOriginMock,
}));

vi.mock("@/shared/lib/abuse/client-ip", () => ({
  getClientIp: () => "127.0.0.1",
}));

import { enforceContactAbuseGuards } from "@/shared/lib/abuse/contact-abuse-guards";

describe("enforceContactAbuseGuards", () => {
  test("rejects cross-origin requests", async () => {
    assertSameSiteOriginMock.mockReturnValue(false);
    const res = await enforceContactAbuseGuards(new Request("http://localhost"), "tok");
    expect(res?.status).toBe(403);
    expect(assertTurnstileTokenMock).not.toHaveBeenCalled();
  });

  test("returns turnstile failure when verification fails", async () => {
    assertSameSiteOriginMock.mockReturnValue(true);
    assertTurnstileTokenMock.mockResolvedValue(
      Response.json({ error: "Captcha failed" }, { status: 400 }),
    );
    const res = await enforceContactAbuseGuards(new Request("http://localhost"), "tok");
    expect(res?.status).toBe(400);
  });

  test("returns null when origin and turnstile pass (rate limits skipped in test env)", async () => {
    assertSameSiteOriginMock.mockReturnValue(true);
    assertTurnstileTokenMock.mockResolvedValue(null);
    const res = await enforceContactAbuseGuards(new Request("http://localhost"), "tok");
    expect(res).toBeNull();
  });
});
