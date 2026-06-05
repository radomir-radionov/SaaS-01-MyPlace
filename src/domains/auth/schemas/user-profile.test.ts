import { describe, expect, test } from "vitest";

import {
  accountKindToUserRole,
  subscriptionTierSchema,
  userRoleSchema,
} from "@/domains/auth/schemas/user-profile";

describe("user-profile schemas", () => {
  test("userRoleSchema accepts known roles", () => {
    expect(userRoleSchema.safeParse("client").success).toBe(true);
    expect(userRoleSchema.safeParse("owner").success).toBe(true);
    expect(userRoleSchema.safeParse("admin").success).toBe(true);
    expect(userRoleSchema.safeParse("guest").success).toBe(false);
  });

  test("subscriptionTierSchema accepts known tiers", () => {
    expect(subscriptionTierSchema.safeParse("free").success).toBe(true);
    expect(subscriptionTierSchema.safeParse("pro").success).toBe(true);
    expect(subscriptionTierSchema.safeParse("pro_plus").success).toBe(true);
    expect(subscriptionTierSchema.safeParse("enterprise").success).toBe(false);
  });

  test("accountKindToUserRole maps sign-up kinds", () => {
    expect(accountKindToUserRole("client")).toBe("client");
    expect(accountKindToUserRole("owner")).toBe("owner");
  });
});
