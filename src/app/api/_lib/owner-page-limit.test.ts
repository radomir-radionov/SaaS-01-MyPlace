import { beforeEach, describe, expect, test, vi } from "vitest";

const ownershipMocks = vi.hoisted(() => ({
  listBusinessesOwnedByUser: vi.fn(),
}));

vi.mock("@/domains/business/server/ownership", () => ({
  listBusinessesOwnedByUser: ownershipMocks.listBusinessesOwnedByUser,
}));

import {
  getOwnerPageLimitsForUser,
  ownerPageLimitResponse,
  requireOwnerWithinPageLimit,
} from "./owner-page-limit";

describe("owner-page-limit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ownershipMocks.listBusinessesOwnedByUser.mockResolvedValue([]);
  });

  test("ownerPageLimitResponse returns 403 payload", async () => {
    const response = ownerPageLimitResponse({
      code: "OWNER_LIMIT_BUSINESSES",
      limit: 3,
      current: 3,
    });
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      code: "OWNER_LIMIT_BUSINESSES",
      limit: 3,
      current: 3,
    });
  });

  test("requireOwnerWithinPageLimit skips non-owners", async () => {
    const result = await requireOwnerWithinPageLimit("user-1", "client");
    expect(result.ok).toBe(true);
    expect(ownershipMocks.listBusinessesOwnedByUser).not.toHaveBeenCalled();
  });

  test("requireOwnerWithinPageLimit allows owners under the limit", async () => {
    ownershipMocks.listBusinessesOwnedByUser.mockResolvedValue([{ id: 1 }]);
    const result = await requireOwnerWithinPageLimit("user-1", "owner");
    expect(result.ok).toBe(true);
  });

  test("requireOwnerWithinPageLimit blocks owners at the limit", async () => {
    ownershipMocks.listBusinessesOwnedByUser.mockResolvedValue([
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ]);
    const result = await requireOwnerWithinPageLimit("user-1", "owner");
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected failure");
    expect(result.response.status).toBe(403);
  });

  test("getOwnerPageLimitsForUser returns empty limits for non-owners", async () => {
    await expect(getOwnerPageLimitsForUser("user-1", "admin")).resolves.toEqual(
      expect.objectContaining({ canCreateBusiness: true, ownedBusinesses: 0 }),
    );
    expect(ownershipMocks.listBusinessesOwnedByUser).not.toHaveBeenCalled();
  });

  test("getOwnerPageLimitsForUser counts owned businesses", async () => {
    ownershipMocks.listBusinessesOwnedByUser.mockResolvedValue([{ id: 1 }]);
    await expect(getOwnerPageLimitsForUser("user-1", "owner")).resolves.toEqual(
      expect.objectContaining({
        ownedBusinesses: 1,
        canCreateBusiness: true,
      }),
    );
  });
});
