import { describe, expect, test } from "vitest";

import {
  accountKindToUserRole,
  userRoleSchema,
} from "@/domains/auth/schemas/user-profile";

describe("user-profile schemas", () => {
  test("userRoleSchema accepts known roles", () => {
    expect(userRoleSchema.safeParse("client").success).toBe(true);
    expect(userRoleSchema.safeParse("owner").success).toBe(true);
    expect(userRoleSchema.safeParse("admin").success).toBe(true);
    expect(userRoleSchema.safeParse("guest").success).toBe(false);
  });

  test("accountKindToUserRole maps sign-up kinds", () => {
    expect(accountKindToUserRole("client")).toBe("client");
    expect(accountKindToUserRole("owner")).toBe("owner");
  });
});
