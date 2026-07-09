import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  getOrCreateUserProfile: vi.fn(),
  readRoleFromUserMetadata: vi.fn(),
  isBusinessOwnedByUser: vi.fn(),
  isBusinessPageActive: vi.fn(),
}));

vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));

vi.mock("@/domains/auth/server/user-profile", () => ({
  getOrCreateUserProfile: mocks.getOrCreateUserProfile,
  getUserProfile: mocks.getOrCreateUserProfile,
  readRoleFromUserMetadata: mocks.readRoleFromUserMetadata,
}));

vi.mock("@/domains/business/server/ownership", () => ({
  isBusinessOwnedByUser: mocks.isBusinessOwnedByUser,
}));

vi.mock("@/domains/business/server/page-active", () => ({
  isBusinessPageActive: mocks.isBusinessPageActive,
}));

import {
  requireActiveSessionUser,
  requireBusinessAccess,
  requireClientRole,
  requireOwnerRole,
  requireSessionUser,
  requireShopperRole,
} from "@/app/api/_lib/business-access-auth";

function sessionUser(id = "user-1") {
  return {
    id,
    email: "user@example.com",
    user_metadata: {},
    app_metadata: {},
  };
}

function profile(role: "client" | "owner" | "admin") {
  return {
    userId: "user-1",
    role,
    subscriptionTier: "free" as const,
    status: "active" as const,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("requireSessionUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("returns 401 when no session", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const result = await requireSessionUser();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(401);
  });

  test("returns userId when session exists", async () => {
    mocks.getSessionUser.mockResolvedValue(sessionUser());
    const result = await requireSessionUser();
    expect(result).toEqual({ ok: true, userId: "user-1" });
  });
});

describe("requireClientRole", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue(sessionUser());
    mocks.readRoleFromUserMetadata.mockReturnValue("client");
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("client"));
  });

  test("allows client", async () => {
    const result = await requireClientRole();
    expect(result.ok).toBe(true);
  });

  test("forbids owner", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("owner"));
    const result = await requireClientRole();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(403);
  });
});

describe("requireOwnerRole", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue(sessionUser());
    mocks.readRoleFromUserMetadata.mockReturnValue("owner");
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("owner"));
  });

  test("allows owner and admin", async () => {
    expect((await requireOwnerRole()).ok).toBe(true);
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("admin"));
    expect((await requireOwnerRole()).ok).toBe(true);
  });

  test("forbids client", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("client"));
    const result = await requireOwnerRole();
    expect(result.ok).toBe(false);
  });
});

describe("requireShopperRole", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue(sessionUser());
    mocks.readRoleFromUserMetadata.mockReturnValue("client");
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("client"));
  });

  test("allows client and owner", async () => {
    expect((await requireShopperRole()).ok).toBe(true);
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("owner"));
    expect((await requireShopperRole()).ok).toBe(true);
  });

  test("forbids admin", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("admin"));
    const result = await requireShopperRole();
    expect(result.ok).toBe(false);
  });

  test("blocks banned profiles", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue({
      ...profile("client"),
      status: "banned" as const,
    });
    const result = await requireShopperRole();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(403);
      const body = (await result.response.json()) as { code?: string };
      expect(body.code).toBe("PROFILE_BANNED");
    }
  });
});

describe("requireActiveSessionUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue(sessionUser());
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("client"));
  });

  test("allows active profiles", async () => {
    expect((await requireActiveSessionUser()).ok).toBe(true);
  });

  test("blocks banned profiles", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue({
      ...profile("client"),
      status: "banned" as const,
    });
    const result = await requireActiveSessionUser();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const body = (await result.response.json()) as { code?: string };
      expect(body.code).toBe("PROFILE_BANNED");
    }
  });
});

describe("requireBusinessAccess", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue(sessionUser());
    mocks.isBusinessOwnedByUser.mockResolvedValue(true);
    mocks.isBusinessPageActive.mockResolvedValue(true);
  });

  test("mutate_catalog blocks banned profiles", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue({
      ...profile("owner"),
      status: "banned" as const,
    });
    const result = await requireBusinessAccess(1, "mutate_catalog");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(403);
      const body = (await result.response.json()) as { code?: string };
      expect(body.code).toBe("PROFILE_BANNED");
    }
  });

  test("mutate_catalog allows admin without ownership", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("admin"));
    const result = await requireBusinessAccess(1, "mutate_catalog");
    expect(result.ok).toBe(true);
    expect(mocks.isBusinessOwnedByUser).not.toHaveBeenCalled();
  });

  test("mutate_catalog requires ownership for owner", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("owner"));
    mocks.isBusinessOwnedByUser.mockResolvedValue(false);
    const result = await requireBusinessAccess(1, "mutate_catalog");
    expect(result.ok).toBe(false);
  });

  test("mutate_catalog blocks inactive page for owner", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("owner"));
    mocks.isBusinessPageActive.mockResolvedValue(false);
    const result = await requireBusinessAccess(1, "mutate_catalog");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(403);
  });

  test("update_business requires owner role and ownership", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("client"));
    expect((await requireBusinessAccess(1, "update_business")).ok).toBe(false);

    mocks.getOrCreateUserProfile.mockResolvedValue(profile("owner"));
    mocks.isBusinessOwnedByUser.mockResolvedValue(false);
    expect((await requireBusinessAccess(1, "update_business")).ok).toBe(false);

    mocks.isBusinessOwnedByUser.mockResolvedValue(true);
    expect((await requireBusinessAccess(1, "update_business")).ok).toBe(true);
  });

  test("delete_business requires owner ownership", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("owner"));
    mocks.isBusinessOwnedByUser.mockResolvedValue(true);
    expect((await requireBusinessAccess(1, "delete_business")).ok).toBe(true);

    mocks.getOrCreateUserProfile.mockResolvedValue(profile("admin"));
    expect((await requireBusinessAccess(1, "delete_business")).ok).toBe(false);

    mocks.getOrCreateUserProfile.mockResolvedValue(profile("owner"));
    mocks.isBusinessOwnedByUser.mockResolvedValue(false);
    expect((await requireBusinessAccess(1, "delete_business")).ok).toBe(false);
  });

  test("update_business blocks inactive page", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("owner"));
    mocks.isBusinessOwnedByUser.mockResolvedValue(true);
    mocks.isBusinessPageActive.mockResolvedValue(false);
    const result = await requireBusinessAccess(1, "update_business");
    expect(result.ok).toBe(false);
  });

  test("mutate_catalog allows owner with active owned page", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue(profile("owner"));
    mocks.isBusinessOwnedByUser.mockResolvedValue(true);
    mocks.isBusinessPageActive.mockResolvedValue(true);
    expect((await requireBusinessAccess(1, "mutate_catalog")).ok).toBe(true);
  });

  test("returns 401 when session missing for business access", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const result = await requireBusinessAccess(1, "update_business");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(401);
  });

  test("requireClientRole and requireShopperRole return 401 without session", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    expect((await requireClientRole()).ok).toBe(false);
    expect((await requireShopperRole()).ok).toBe(false);
    expect((await requireOwnerRole()).ok).toBe(false);
  });
});
