import { beforeEach, describe, expect, test, vi } from "vitest";

const accessMocks = vi.hoisted(() => ({
  requireSessionUser: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  listBusinessesOwnedByUser: vi.fn(),
  getDemoPageClaimStatus: vi.fn(),
  getOrCreateUserProfile: vi.fn(),
  enforceSingleActivePageForFreeTier: vi.fn(),
}));

const guardMocks = vi.hoisted(() => ({
  getOwnerSubscriptionForMine: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireSessionUser: accessMocks.requireSessionUser,
}));
vi.mock("@/app/api/_lib/owner-subscription-guards", () => ({
  getOwnerSubscriptionForMine: guardMocks.getOwnerSubscriptionForMine,
}));
vi.mock("@/domains/business/server/ownership", () => ({
  listBusinessesOwnedByUser: domainMocks.listBusinessesOwnedByUser,
  getDemoPageClaimStatus: domainMocks.getDemoPageClaimStatus,
  CLAIMABLE_DEMO_SLUG: "demo-cafe",
}));
vi.mock("@/domains/auth/server/user-profile", () => ({
  getOrCreateUserProfile: domainMocks.getOrCreateUserProfile,
}));
vi.mock("@/domains/business/server/page-active", () => ({
  enforceSingleActivePageForFreeTier: domainMocks.enforceSingleActivePageForFreeTier,
}));

import { GET } from "./route";

describe("GET /api/businesses/mine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: true,
      userId: "user-1",
    });
    domainMocks.getOrCreateUserProfile.mockResolvedValue({
      userId: "user-1",
      role: "owner",
      subscriptionTier: "free",
      createdAt: "",
      updatedAt: "",
    });
    domainMocks.listBusinessesOwnedByUser.mockResolvedValue([]);
    domainMocks.getDemoPageClaimStatus.mockResolvedValue("unclaimed");
    guardMocks.getOwnerSubscriptionForMine.mockResolvedValue({ tier: "free" });
    domainMocks.enforceSingleActivePageForFreeTier.mockResolvedValue(undefined);
  });

  test("returns 401 without session", async () => {
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await GET();
    expect(response.status).toBe(401);
  });

  test("returns owned businesses", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    const body = (await response.json()) as { businesses: unknown[] };
    expect(Array.isArray(body.businesses)).toBe(true);
  });

  test("enforces single active page for free-tier owners", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(domainMocks.enforceSingleActivePageForFreeTier).toHaveBeenCalledWith(
      "user-1",
    );
  });

  test("returns 500 when loading fails", async () => {
    domainMocks.listBusinessesOwnedByUser.mockRejectedValue(new Error("db down"));
    const response = await GET();
    expect(response.status).toBe(500);
  });
});
