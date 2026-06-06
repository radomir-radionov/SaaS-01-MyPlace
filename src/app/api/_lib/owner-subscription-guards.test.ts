import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  getOrCreateUserProfile: vi.fn(),
  readRoleFromUserMetadata: vi.fn(),
  getOwnerSubscriptionSummary: vi.fn(),
  checkOwnerBusinessLimit: vi.fn(),
  checkOwnerServiceLimit: vi.fn(),
  checkOwnerProductLimit: vi.fn(),
  checkOwnerCategoryLimit: vi.fn(),
}));

vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));

vi.mock("@/domains/auth/server/user-profile", () => ({
  getOrCreateUserProfile: mocks.getOrCreateUserProfile,
  readRoleFromUserMetadata: mocks.readRoleFromUserMetadata,
}));

vi.mock("@/domains/auth/server/owner-subscription", () => ({
  getOwnerSubscriptionSummary: mocks.getOwnerSubscriptionSummary,
  checkOwnerBusinessLimit: mocks.checkOwnerBusinessLimit,
  checkOwnerServiceLimit: mocks.checkOwnerServiceLimit,
  checkOwnerProductLimit: mocks.checkOwnerProductLimit,
  checkOwnerCategoryLimit: mocks.checkOwnerCategoryLimit,
}));

import {
  getOwnerSubscriptionForMine,
  ownerLimitResponse,
  requireOwnerWithinBusinessLimit,
  requireOwnerWithinCategoryLimit,
  requireOwnerWithinProductLimit,
  requireOwnerWithinServiceLimit,
} from "@/app/api/_lib/owner-subscription-guards";

const summary = { tier: "free" as const, limits: {}, usage: {} };

describe("owner-subscription-guards", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue({
      id: "user-1",
      user_metadata: { account_kind: "owner" },
    });
    mocks.readRoleFromUserMetadata.mockReturnValue("owner");
    mocks.getOwnerSubscriptionSummary.mockResolvedValue(summary);
    mocks.checkOwnerBusinessLimit.mockReturnValue(null);
    mocks.checkOwnerServiceLimit.mockReturnValue(null);
    mocks.checkOwnerProductLimit.mockReturnValue(null);
    mocks.checkOwnerCategoryLimit.mockReturnValue(null);
  });

  test("ownerLimitResponse maps violation to 403", async () => {
    const response = ownerLimitResponse({
      code: "OWNER_LIMIT_BUSINESSES",
      limit: 1,
      current: 2,
    });
    expect(response.status).toBe(403);
    const body = (await response.json()) as { code: string };
    expect(body.code).toBe("OWNER_LIMIT_BUSINESSES");
  });

  test("skips limits for non-owner roles", async () => {
    expect((await requireOwnerWithinBusinessLimit("user-1", "admin")).ok).toBe(
      true,
    );
    expect(mocks.getOwnerSubscriptionSummary).not.toHaveBeenCalled();
  });

  test("returns limit response when business cap exceeded", async () => {
    mocks.checkOwnerBusinessLimit.mockReturnValue({
      code: "OWNER_LIMIT_BUSINESSES",
      limit: 1,
      current: 2,
    });
    const result = await requireOwnerWithinBusinessLimit("user-1", "owner");
    expect(result.ok).toBe(false);
  });

  test("allows owner within limits when no violation", async () => {
    expect((await requireOwnerWithinBusinessLimit("user-1", "owner")).ok).toBe(
      true,
    );
    expect((await requireOwnerWithinServiceLimit("user-1", "owner")).ok).toBe(
      true,
    );
    expect((await requireOwnerWithinProductLimit("user-1", "owner")).ok).toBe(
      true,
    );
    expect((await requireOwnerWithinCategoryLimit("user-1", "owner")).ok).toBe(
      true,
    );
  });

  test("enforces service, product, and category limits", async () => {
    mocks.checkOwnerServiceLimit.mockReturnValue({
      code: "OWNER_LIMIT_SERVICES",
      limit: 5,
      current: 6,
    });
    expect((await requireOwnerWithinServiceLimit("user-1", "owner")).ok).toBe(
      false,
    );

    mocks.checkOwnerProductLimit.mockReturnValue({
      code: "OWNER_LIMIT_PRODUCTS",
      limit: 5,
      current: 6,
    });
    expect((await requireOwnerWithinProductLimit("user-1", "owner")).ok).toBe(
      false,
    );

    mocks.checkOwnerCategoryLimit.mockReturnValue({
      code: "OWNER_LIMIT_CATEGORIES",
      limit: 3,
      current: 4,
    });
    expect((await requireOwnerWithinCategoryLimit("user-1", "owner")).ok).toBe(
      false,
    );
  });

  test("getOwnerSubscriptionForMine returns null for non-owner profile", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue({
      userId: "user-1",
      role: "client",
      subscriptionTier: "free",
      createdAt: "",
      updatedAt: "",
    });
    expect(await getOwnerSubscriptionForMine("user-1")).toBeNull();
  });

  test("uses session metadata when checking limits for the signed-in owner", async () => {
    mocks.getSessionUser.mockResolvedValue({
      id: "user-1",
      user_metadata: { account_kind: "owner" },
    });
    mocks.readRoleFromUserMetadata.mockReturnValue("owner");

    await requireOwnerWithinBusinessLimit("user-1", "owner");

    expect(mocks.getOwnerSubscriptionSummary).toHaveBeenCalledWith(
      "user-1",
      "owner",
    );
  });

  test("getOwnerSubscriptionForMine returns summary for owner", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue({
      userId: "user-1",
      role: "owner",
      subscriptionTier: "free",
      createdAt: "",
      updatedAt: "",
    });
    await getOwnerSubscriptionForMine("user-1");
    expect(mocks.getOwnerSubscriptionSummary).toHaveBeenCalledWith(
      "user-1",
      "owner",
    );
  });
});
