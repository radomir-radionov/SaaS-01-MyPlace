import { beforeEach, describe, expect, test, vi } from "vitest";

const accessMocks = vi.hoisted(() => ({
  requireSessionUser: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  listBusinessesOwnedByUser: vi.fn(),
  getDemoPageClaimStatus: vi.fn(),
}));

const profileMocks = vi.hoisted(() => ({
  getOrCreateUserProfile: vi.fn(),
  readRoleFromUserMetadata: vi.fn(),
}));

const sessionMocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireSessionUser: accessMocks.requireSessionUser,
}));
vi.mock("@/domains/business/server/ownership", () => ({
  listBusinessesOwnedByUser: domainMocks.listBusinessesOwnedByUser,
  getDemoPageClaimStatus: domainMocks.getDemoPageClaimStatus,
  CLAIMABLE_DEMO_SLUG: "demo-salon",
}));
vi.mock("@/domains/auth/server/user-profile", () => ({
  getOrCreateUserProfile: profileMocks.getOrCreateUserProfile,
  readRoleFromUserMetadata: profileMocks.readRoleFromUserMetadata,
}));
vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: sessionMocks.getSessionUser,
}));

import { GET } from "./route";

describe("GET /api/businesses/mine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: true,
      userId: "user-1",
    });
    domainMocks.listBusinessesOwnedByUser.mockResolvedValue([]);
    domainMocks.getDemoPageClaimStatus.mockResolvedValue("available");
    sessionMocks.getSessionUser.mockResolvedValue({
      id: "user-1",
      user_metadata: { role: "owner" },
    });
    profileMocks.readRoleFromUserMetadata.mockReturnValue("owner");
    profileMocks.getOrCreateUserProfile.mockResolvedValue({
      role: "owner",
    });
  });

  test("returns 401 without session", async () => {
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await GET();
    expect(response.status).toBe(401);
  });

  test("returns owned businesses and page limits", async () => {
    domainMocks.listBusinessesOwnedByUser.mockResolvedValue([
      { businessId: 1, slug: "cafe-a", name: "Cafe A", pageActive: true },
      { businessId: 2, slug: "cafe-b", name: "Cafe B", pageActive: true },
      { businessId: 3, slug: "cafe-c", name: "Cafe C", pageActive: true },
    ]);
    const response = await GET();
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      businesses: unknown[];
      pageLimits: {
        maxBusinesses: number;
        ownedBusinesses: number;
        canCreateBusiness: boolean;
      };
    };
    expect(Array.isArray(body.businesses)).toBe(true);
    expect(body.pageLimits).toEqual({
      maxBusinesses: 3,
      ownedBusinesses: 3,
      canCreateBusiness: false,
    });
    expect(body).not.toHaveProperty("subscription");
  });

  test("returns 500 when loading fails", async () => {
    domainMocks.listBusinessesOwnedByUser.mockRejectedValue(new Error("db down"));
    const response = await GET();
    expect(response.status).toBe(500);
  });
});
