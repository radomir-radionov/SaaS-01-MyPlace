import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  getSessionUser: vi.fn(),
  getOrCreateUserProfile: vi.fn(),
  readRoleFromUserMetadata: vi.fn(),
  syncOAuthDisplayNameIfMissing: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/domains/auth/server/user-profile", () => ({
  getOrCreateUserProfile: mocks.getOrCreateUserProfile,
  readRoleFromUserMetadata: mocks.readRoleFromUserMetadata,
}));
vi.mock("@/domains/auth/server/profile-metadata", () => ({
  syncOAuthDisplayNameIfMissing: mocks.syncOAuthDisplayNameIfMissing,
}));

import { GET } from "./route";

describe("GET /api/auth/me", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.cookies.mockResolvedValue({});
    mocks.createClient.mockReturnValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
    });
    mocks.readRoleFromUserMetadata.mockReturnValue("client");
    mocks.getOrCreateUserProfile.mockResolvedValue({
      userId: "user-1",
      role: "client",
      subscriptionTier: "free",
      createdAt: "",
      updatedAt: "",
    });
  });

  test("returns null user for guests", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ user: null });
  });

  test("returns public user when session exists", async () => {
    mocks.getSessionUser.mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      user_metadata: {},
      app_metadata: {},
      created_at: "2026-01-01T00:00:00.000Z",
    });
    const response = await GET();
    expect(response.status).toBe(200);
    const body = (await response.json()) as { user: { id: string } };
    expect(body.user.id).toBe("user-1");
  });

  test("refreshes user after OAuth display-name sync", async () => {
    const refreshedUser = {
      id: "user-1",
      email: "user@example.com",
      user_metadata: { display_name: "Synced" },
      app_metadata: {},
      created_at: "2026-01-01T00:00:00.000Z",
    };
    mocks.getSessionUser.mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      user_metadata: {},
      app_metadata: {},
      created_at: "2026-01-01T00:00:00.000Z",
    });
    mocks.createClient.mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: refreshedUser } }),
      },
    });
    mocks.syncOAuthDisplayNameIfMissing.mockResolvedValue(undefined);

    const response = await GET();
    expect(response.status).toBe(200);
    expect(mocks.syncOAuthDisplayNameIfMissing).toHaveBeenCalled();
  });

  test("still returns user when OAuth sync fails", async () => {
    mocks.getSessionUser.mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      user_metadata: {},
      app_metadata: {},
      created_at: "2026-01-01T00:00:00.000Z",
    });
    mocks.syncOAuthDisplayNameIfMissing.mockRejectedValue(new Error("sync failed"));

    const response = await GET();
    expect(response.status).toBe(200);
    const body = (await response.json()) as { user: { id: string } };
    expect(body.user.id).toBe("user-1");
  });
});
