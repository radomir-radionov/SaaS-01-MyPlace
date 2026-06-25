import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  getUserProfile: vi.fn(),
  getOrCreateUserProfile: vi.fn(),
  syncOAuthDisplayNameIfMissing: vi.fn(),
  cookies: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/domains/auth/server/user-profile", () => ({
  getUserProfile: mocks.getUserProfile,
  getOrCreateUserProfile: mocks.getOrCreateUserProfile,
  readRoleFromUserMetadata: vi.fn(() => "client"),
}));
vi.mock("@/domains/auth/server/profile-metadata", () => ({
  syncOAuthDisplayNameIfMissing: mocks.syncOAuthDisplayNameIfMissing,
}));
vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
}));

import {
  resolvePublicSessionUser,
  resolvePublicSessionUserForSnapshot,
} from "@/domains/auth/server/resolve-public-session-user";

const authUser = {
  id: "user-1",
  email: "user@example.com",
  user_metadata: {},
  app_metadata: {},
  created_at: "2026-01-01T00:00:00.000Z",
};

const profile = {
  userId: "user-1",
  role: "client" as const,
  subscriptionTier: "free" as const,
  bepaidCustomerId: null,
  bepaidSubscriptionId: null,
  bepaidSubscriptionState: null,
  bepaidPlanId: null,
  bepaidActiveTo: null,
  createdAt: "",
  updatedAt: "",
};

describe("resolvePublicSessionUserForSnapshot", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue(authUser);
    mocks.getUserProfile.mockResolvedValue(profile);
  });

  test("returns null for guests without touching profile", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    await expect(resolvePublicSessionUserForSnapshot()).resolves.toBeNull();
    expect(mocks.getUserProfile).not.toHaveBeenCalled();
  });

  test("reads profile without OAuth sync or upsert", async () => {
    const user = await resolvePublicSessionUserForSnapshot();
    expect(user?.id).toBe("user-1");
    expect(mocks.getUserProfile).toHaveBeenCalledWith("user-1");
    expect(mocks.syncOAuthDisplayNameIfMissing).not.toHaveBeenCalled();
    expect(mocks.getOrCreateUserProfile).not.toHaveBeenCalled();
  });
});

describe("resolvePublicSessionUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.cookies.mockResolvedValue({});
    mocks.createClient.mockReturnValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: authUser } }) },
    });
    mocks.getSessionUser.mockResolvedValue(authUser);
    mocks.getOrCreateUserProfile.mockResolvedValue(profile);
    mocks.syncOAuthDisplayNameIfMissing.mockResolvedValue(undefined);
  });

  test("runs OAuth sync and ensures profile exists", async () => {
    const user = await resolvePublicSessionUser();
    expect(user?.id).toBe("user-1");
    expect(mocks.syncOAuthDisplayNameIfMissing).toHaveBeenCalled();
    expect(mocks.getOrCreateUserProfile).toHaveBeenCalledWith("user-1", "client");
    expect(mocks.getUserProfile).not.toHaveBeenCalled();
  });
});
