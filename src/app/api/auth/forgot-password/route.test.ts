import { beforeEach, describe, expect, test, vi } from "vitest";

import { nextJsonRequest } from "@test/route-handler-helpers";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  enforceForgotPasswordAbuseGuards: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/shared/lib/abuse/auth-abuse-guards", () => ({
  enforceForgotPasswordAbuseGuards: mocks.enforceForgotPasswordAbuseGuards,
}));

import { POST } from "./route";

describe("POST /api/auth/forgot-password", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.cookies.mockResolvedValue({});
    mocks.enforceForgotPasswordAbuseGuards.mockResolvedValue(null);
    mocks.resetPasswordForEmail.mockResolvedValue({ error: null });
    mocks.createClient.mockReturnValue({
      auth: { resetPasswordForEmail: mocks.resetPasswordForEmail },
    });
  });

  test("accepts valid email", async () => {
    const response = await POST(
      nextJsonRequest("/api/auth/forgot-password", "POST", {
        email: "user@example.com",
        locale: "en",
      }),
    );
    expect(response.status).toBe(200);
  });

  test("rejects invalid email", async () => {
    const response = await POST(
      nextJsonRequest("/api/auth/forgot-password", "POST", {
        email: "bad",
        locale: "en",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid JSON", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 when Supabase rejects reset email", async () => {
    mocks.resetPasswordForEmail.mockResolvedValue({
      error: { message: "Rate limit exceeded" },
    });
    const response = await POST(
      nextJsonRequest("/api/auth/forgot-password", "POST", {
        email: "user@example.com",
        locale: "en",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns fallback when reset email error has no message", async () => {
    mocks.resetPasswordForEmail.mockResolvedValue({
      error: { message: "" },
    });
    const response = await POST(
      nextJsonRequest("/api/auth/forgot-password", "POST", {
        email: "user@example.com",
        locale: "en",
      }),
    );
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Could not send reset email",
    });
  });

  test("uses request URL origin when header is missing", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/auth/forgot-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "user@example.com", locale: "en" }),
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith(
      "user@example.com",
      expect.objectContaining({
        redirectTo: expect.stringContaining("myplace.test"),
      }),
    );
  });

  test("returns abuse guard response when present", async () => {
    mocks.enforceForgotPasswordAbuseGuards.mockResolvedValue(
      Response.json({ error: "Too many requests" }, { status: 429 }),
    );
    const response = await POST(
      nextJsonRequest("/api/auth/forgot-password", "POST", {
        email: "user@example.com",
        locale: "en",
      }),
    );
    expect(response.status).toBe(429);
    expect(mocks.resetPasswordForEmail).not.toHaveBeenCalled();
  });
});
