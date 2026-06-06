import { describe, expect, test } from "vitest";

import type { PublicUser } from "@/domains/auth/types/public-user";
import {
  accountKindFromPublicUser,
  canAccessMessages,
  canAccessOwnerOverview,
  canAccessPricing,
  canAddToFavorites,
  canAddToRequest,
  canEditCatalog,
  canFollowBusiness,
  canSendMessage,
  canSubmitReview,
  canSubscribe,
  hasOwnerNavAccess,
  hasSellerOverviewAccess,
  hasSubscriptionProduct,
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
    subscriptionTier: "free",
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
      subscriptionTier: "free",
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
    expect(isBrowseShellUser(user("admin"))).toBe(false);
  });

  test("consumer actions for client and owner", () => {
    expect(canSubmitReview(user("client"))).toBe(true);
    expect(canSubmitReview(user("owner"))).toBe(true);
    expect(canSubmitReview(user("admin"))).toBe(false);
    expect(canSubmitReview(null)).toBe(false);

    expect(canFollowBusiness(user("client"))).toBe(true);
    expect(canAddToFavorites(user("owner"))).toBe(true);
    expect(canAddToRequest(user("client"))).toBe(true);
    expect(canSendMessage(user("client"))).toBe(true);
    expect(canAccessMessages(user("owner"))).toBe(true);
    expect(canFollowBusiness(user("admin"))).toBe(false);
  });

  test("subscription and pricing", () => {
    expect(canSubscribe(user("owner"))).toBe(true);
    expect(canSubscribe(user("client"))).toBe(false);
    expect(hasSubscriptionProduct(user("client"))).toBe(true);
    expect(hasSubscriptionProduct(null)).toBe(false);
    expect(canAccessPricing(null)).toBe(true);
    expect(canAccessPricing(user("client"))).toBe(false);
    expect(canAccessPricing(user("owner"))).toBe(true);
  });

  test("owner overview requires pro tier", () => {
    expect(canAccessOwnerOverview(user("owner", { subscriptionTier: "free" }))).toBe(
      false,
    );
    expect(
      canAccessOwnerOverview(user("owner", { subscriptionTier: "pro" })),
    ).toBe(true);
    expect(canAccessOwnerOverview(user("admin"))).toBe(true);
    expect(hasSellerOverviewAccess(user("admin"))).toBe(true);
  });

  test("accountKindFromPublicUser", () => {
    expect(accountKindFromPublicUser(user("owner"))).toBe("owner");
    expect(accountKindFromPublicUser(user("client"))).toBe("client");
    expect(accountKindFromPublicUser(null)).toBe("client");
  });

  test("consumer helpers require explicit client or owner role", () => {
    const metadataOwner = {
      id: "user-1",
      email: "x@example.com",
      user_metadata: { account_kind: "owner" },
      created_at: "2026-01-01T00:00:00.000Z",
      subscriptionTier: "free",
    } as unknown as PublicUser;

    expect(canSubmitReview(metadataOwner)).toBe(false);
    expect(canFollowBusiness(metadataOwner)).toBe(false);
    expect(canAddToFavorites(metadataOwner)).toBe(false);
    expect(canAddToRequest(metadataOwner)).toBe(false);
    expect(canSendMessage(metadataOwner)).toBe(false);
    expect(canAccessMessages(metadataOwner)).toBe(false);
  });

  test("owner overview denies clients and guests", () => {
    expect(canAccessOwnerOverview(user("client"))).toBe(false);
    expect(canAccessOwnerOverview(null)).toBe(false);
    expect(canAccessPricing(user("admin"))).toBe(true);
  });

  test("guest and admin deny consumer helpers", () => {
    expect(canSendMessage(null)).toBe(false);
    expect(canAccessMessages(user("admin"))).toBe(false);
    expect(canAddToFavorites(user("admin"))).toBe(false);
    expect(canAddToRequest(null)).toBe(false);
    expect(canSubscribe(user("admin"))).toBe(false);
    expect(hasSubscriptionProduct(user("admin"))).toBe(false);
    expect(canAccessOwnerOverview(null)).toBe(false);
    expect(hasOwnerNavAccess(user("admin"))).toBe(false);
  });
});
