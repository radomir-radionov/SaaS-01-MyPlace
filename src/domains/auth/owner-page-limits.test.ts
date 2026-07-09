import { describe, expect, test } from "vitest";

import {
  canCreateOwnerBusiness,
  MAX_OWNER_BUSINESSES,
  ownerBusinessLimitViolation,
  ownerPageLimitsFromCount,
} from "./owner-page-limits";

describe("owner-page-limits", () => {
  test("allows creation below the cap", () => {
    expect(canCreateOwnerBusiness(0)).toBe(true);
    expect(canCreateOwnerBusiness(1)).toBe(true);
    expect(canCreateOwnerBusiness(MAX_OWNER_BUSINESSES - 1)).toBe(true);
  });

  test("blocks creation at the cap", () => {
    expect(canCreateOwnerBusiness(MAX_OWNER_BUSINESSES)).toBe(false);
    expect(canCreateOwnerBusiness(MAX_OWNER_BUSINESSES + 2)).toBe(false);
  });

  test("returns violation details when at limit", () => {
    expect(ownerBusinessLimitViolation(1)).toBeNull();
    expect(ownerBusinessLimitViolation(2)).toEqual({
      code: "OWNER_LIMIT_BUSINESSES",
      limit: 2,
      current: 2,
    });
  });

  test("builds page limits payload", () => {
    expect(ownerPageLimitsFromCount(1)).toEqual({
      maxBusinesses: 2,
      ownedBusinesses: 1,
      canCreateBusiness: true,
    });
    expect(ownerPageLimitsFromCount(2).canCreateBusiness).toBe(false);
  });
});
