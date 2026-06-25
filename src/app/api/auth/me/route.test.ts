import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  resolvePublicSessionUser: vi.fn(),
}));

vi.mock("@/domains/auth/server/resolve-public-session-user", () => ({
  resolvePublicSessionUser: mocks.resolvePublicSessionUser,
}));

import { GET } from "./route";

describe("GET /api/auth/me", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("returns null user for guests", async () => {
    mocks.resolvePublicSessionUser.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ user: null });
  });

  test("returns public user when session exists", async () => {
    mocks.resolvePublicSessionUser.mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      user_metadata: {},
      created_at: "2026-01-01T00:00:00.000Z",
      role: "client",
      subscriptionTier: "free",
    });
    const response = await GET();
    expect(response.status).toBe(200);
    const body = (await response.json()) as { user: { id: string } };
    expect(body.user.id).toBe("user-1");
  });
});
