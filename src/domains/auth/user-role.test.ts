import { describe, expect, test } from "vitest";

import type { PublicUser } from "@/domains/auth/types/public-user";
import {
  canAccessPricing,
  canEditCatalog,
  hasOwnerNavAccess,
  isBannedUser,
  isBrowseShellUser,
  isGuestUser,
  resolveUserRoleFromPublicUser,
} from "@/domains/auth/user-role";

function user(
  role: PublicUser["role"],
  overrides: Partial<PublicUser> = {},
): PublicUser {
  return {
    id: "user-1",
    email: "user@example.com",
    user_metadata: {},
    created_at: "2026-01-01T00:00:00.000Z",
    role,
    status: "active",
    ...overrides,
  };
}

describe("resolveUserRoleFromPublicUser", () => {
  test("defaults null user to client", () => {
    expect(resolveUserRoleFromPublicUser(null)).toBe("client");
  });

  test("uses explicit role when set", () => {
    expect(resolveUserRoleFromPublicUser(user("owner"))).toBe("owner");
  });

  test("falls back to user metadata account kind when role missing", () => {
    const withoutRole = {
      id: "user-1",
      email: "x@example.com",
      user_metadata: { account_kind: "owner" },
      created_at: "2026-01-01T00:00:00.000Z",
    } as unknown as PublicUser;
    expect(resolveUserRoleFromPublicUser(withoutRole)).toBe("owner");
  });
});

describe("isGuestUser", () => {
  test("detects signed-out visitors", () => {
    expect(isGuestUser(null)).toBe(true);
    expect(isGuestUser(undefined)).toBe(true);
    expect(isGuestUser(user("client"))).toBe(false);
  });
});

describe("role helpers", () => {
  test("owner nav and catalog access", () => {
    expect(hasOwnerNavAccess(user("owner"))).toBe(true);
    expect(hasOwnerNavAccess(user("client"))).toBe(false);
    expect(canEditCatalog(user("owner"))).toBe(true);
    expect(canEditCatalog(user("admin"))).toBe(true);
    expect(canEditCatalog(user("client"))).toBe(false);
  });

  test("browse shell membership", () => {
    expect(isBrowseShellUser(null)).toBe(true);
    expect(isBrowseShellUser(user("client"))).toBe(true);
    expect(isBrowseShellUser(user("owner"))).toBe(true);
    expect(isBrowseShellUser(user("admin"))).toBe(true);
  });

  test("banned users lose write capabilities", () => {
    const banned = user("client", { status: "banned" });
    expect(isBannedUser(banned)).toBe(true);
    expect(canEditCatalog(user("owner", { status: "banned" }))).toBe(false);
    expect(hasOwnerNavAccess(user("owner", { status: "banned" }))).toBe(false);
  });

  test("pricing is available to guests, owners, and admins", () => {
    expect(canAccessPricing(null)).toBe(true);
    expect(canAccessPricing(user("owner"))).toBe(true);
    expect(canAccessPricing(user("admin"))).toBe(true);
    expect(canAccessPricing(user("client"))).toBe(false);
  });
});
