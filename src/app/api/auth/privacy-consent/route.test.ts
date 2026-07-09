import { beforeEach, describe, expect, test, vi } from "vitest";

import { nextJsonRequest } from "@/test/route-handler-helpers";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  getSessionUser: vi.fn(),
  recordPrivacyConsent: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/domains/auth/server/privacy-consent", () => ({
  PRIVACY_POLICY_VERSION: "2026-07-09",
  recordPrivacyConsent: mocks.recordPrivacyConsent,
}));

async function loadRoute() {
  vi.resetModules();
  mocks.cookies.mockResolvedValue({});
  mocks.createClient.mockReturnValue({
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
  });
  mocks.getSessionUser.mockResolvedValue({ id: "user-1", email: "a@b.com" });
  mocks.recordPrivacyConsent.mockResolvedValue(undefined);
  return import("./route");
}

describe("POST /api/auth/privacy-consent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("records consent for signed-in user", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      nextJsonRequest("/api/auth/privacy-consent", "POST", {
        acceptedPrivacyPolicy: true,
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.recordPrivacyConsent).toHaveBeenCalledWith("user-1", {
      version: "2026-07-09",
      consentedAt: expect.any(String),
    });
  });

  test("returns 401 when not signed in", async () => {
    const { POST } = await loadRoute();
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await POST(
      nextJsonRequest("/api/auth/privacy-consent", "POST", {
        acceptedPrivacyPolicy: true,
      }),
    );
    expect(response.status).toBe(401);
  });

  test("returns 400 without accepted privacy policy", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      nextJsonRequest("/api/auth/privacy-consent", "POST", {}),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid JSON", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      new Request("https://myplace.test/api/auth/privacy-consent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when recording consent fails", async () => {
    const { POST } = await loadRoute();
    mocks.recordPrivacyConsent.mockRejectedValue(new Error("db down"));
    const response = await POST(
      nextJsonRequest("/api/auth/privacy-consent", "POST", {
        acceptedPrivacyPolicy: true,
      }),
    );
    expect(response.status).toBe(500);
  });
});
