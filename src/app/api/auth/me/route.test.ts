import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  resolvePublicSessionUser: vi.fn(),
  getSessionUser: vi.fn(),
  getPrivacyConsent: vi.fn(),
  userNeedsPrivacyConsent: vi.fn(),
}));

vi.mock("@/domains/auth/server/resolve-public-session-user", () => ({
  resolvePublicSessionUser: mocks.resolvePublicSessionUser,
}));
vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/domains/auth/server/privacy-consent", () => ({
  getPrivacyConsent: mocks.getPrivacyConsent,
  userNeedsPrivacyConsent: mocks.userNeedsPrivacyConsent,
}));

import { GET } from "./route";

describe("GET /api/auth/me", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.userNeedsPrivacyConsent.mockReturnValue(false);
    mocks.getPrivacyConsent.mockResolvedValue({
      privacyPolicyVersion: "1",
      privacyConsentedAt: "2026-01-01T00:00:00.000Z",
    });
  });

  test("returns null user for guests", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    mocks.resolvePublicSessionUser.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      user: null,
      needsPrivacyConsent: false,
    });
  });

  test("returns public user when session exists", async () => {
    mocks.getSessionUser.mockResolvedValue({ id: "user-1" });
    mocks.resolvePublicSessionUser.mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      user_metadata: {},
      created_at: "2026-01-01T00:00:00.000Z",
      role: "client",
      status: "active",
    });
    const response = await GET();
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      user: { id: string; status: string };
      needsPrivacyConsent: boolean;
    };
    expect(body.user.id).toBe("user-1");
    expect(body.user.status).toBe("active");
    expect(body.needsPrivacyConsent).toBe(false);
  });

  test("falls back to needing consent when consent lookup fails", async () => {
    mocks.getSessionUser.mockResolvedValue({ id: "user-1" });
    mocks.resolvePublicSessionUser.mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      user_metadata: {},
      created_at: "2026-01-01T00:00:00.000Z",
      role: "client",
      status: "active",
    });
    mocks.getPrivacyConsent.mockRejectedValue(new Error("db down"));
    const response = await GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      needsPrivacyConsent: true,
    });
  });
});
