import { beforeEach, describe, expect, test, vi } from "vitest";

import { nextJsonRequest } from "@/test/route-handler-helpers";

const mocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  createClient: vi.fn(),
  getSessionUser: vi.fn(),
  assertProfileNotBanned: vi.fn(),
  getOrCreateUserProfile: vi.fn(),
  readRoleFromUserMetadata: vi.fn(),
  upsertUserProfile: vi.fn(),
  updateAuthUserProfileMetadata: vi.fn(),
  updateAuthUserMetadata: vi.fn(),
  toPublicUser: vi.fn(),
  assertTextAllowed: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/shared/lib/supabase/auth/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/app/api/_lib/business-access-auth", () => ({
  PROFILE_BANNED_CODE: "PROFILE_BANNED",
  assertProfileNotBanned: mocks.assertProfileNotBanned,
}));
vi.mock("@/domains/auth/server/user-profile", () => ({
  getOrCreateUserProfile: mocks.getOrCreateUserProfile,
  readRoleFromUserMetadata: mocks.readRoleFromUserMetadata,
  upsertUserProfile: mocks.upsertUserProfile,
}));
vi.mock("@/domains/auth/server/profile-metadata", () => ({
  updateAuthUserProfileMetadata: mocks.updateAuthUserProfileMetadata,
  updateAuthUserMetadata: mocks.updateAuthUserMetadata,
  USER_METADATA_DISPLAY_NAME: "display_name",
  USER_METADATA_FIRST_NAME: "first_name",
  USER_METADATA_LAST_NAME: "last_name",
}));
vi.mock("@/domains/auth/server/public-user", () => ({
  toPublicUser: mocks.toPublicUser,
}));
vi.mock("@/shared/lib/moderation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/lib/moderation")>();
  return {
    ...actual,
    assertTextAllowed: mocks.assertTextAllowed,
  };
});

import { PATCH } from "./route";

const authUser = {
  id: "user-1",
  email: "user@example.com",
  user_metadata: { account_kind: "client" },
  app_metadata: {},
};

describe("PATCH /api/auth/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.cookies.mockResolvedValue({});
    mocks.getSessionUser.mockResolvedValue(authUser);
    mocks.assertProfileNotBanned.mockResolvedValue({ ok: true });
    mocks.createClient.mockReturnValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: authUser } }) },
    });
    mocks.readRoleFromUserMetadata.mockReturnValue("client");
    mocks.getOrCreateUserProfile.mockResolvedValue({
      userId: "user-1",
      role: "client",
      subscriptionTier: "free",
      status: "active",
      createdAt: "",
      updatedAt: "",
    });
    mocks.updateAuthUserProfileMetadata.mockResolvedValue({ user: authUser });
    mocks.toPublicUser.mockReturnValue({
      id: "user-1",
      role: "client",
      status: "active",
    });
    mocks.assertTextAllowed.mockResolvedValue(undefined);
  });

  test("returns 401 without session", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await PATCH(
      nextJsonRequest("/api/auth/profile", "PATCH", { name: "Alex" }),
    );
    expect(response.status).toBe(401);
  });

  test("updates display name", async () => {
    const response = await PATCH(
      nextJsonRequest("/api/auth/profile", "PATCH", { name: "Alex" }),
    );
    expect(response.status).toBe(200);
    expect(mocks.assertTextAllowed).toHaveBeenCalledWith({
      surface: "profile",
      fields: [{ name: "display name", text: "Alex" }],
    });
    expect(mocks.updateAuthUserProfileMetadata).toHaveBeenCalled();
  });

  test("rejects blocked display name", async () => {
    const { ContentModerationError } = await import("@/shared/lib/moderation");
    mocks.assertTextAllowed.mockRejectedValue(
      new ContentModerationError({
        reason: "local-policy",
        surface: "profile",
      }),
    );
    const response = await PATCH(
      nextJsonRequest("/api/auth/profile", "PATCH", { name: "bad name" }),
    );
    expect(response.status).toBe(400);
    expect(mocks.updateAuthUserProfileMetadata).not.toHaveBeenCalled();
  });

  test("returns 503 when moderation is unavailable", async () => {
    const { ContentModerationUnavailableError } = await import(
      "@/shared/lib/moderation"
    );
    mocks.assertTextAllowed.mockRejectedValue(
      new ContentModerationUnavailableError("profile"),
    );
    const response = await PATCH(
      nextJsonRequest("/api/auth/profile", "PATCH", { name: "Alex" }),
    );
    expect(response.status).toBe(503);
    expect(mocks.updateAuthUserProfileMetadata).not.toHaveBeenCalled();
  });

  test("rejects empty patch body", async () => {
    const response = await PATCH(
      nextJsonRequest("/api/auth/profile", "PATCH", {}),
    );
    expect(response.status).toBe(400);
  });

  test("rejects invalid JSON", async () => {
    const response = await PATCH(
      new Request("https://myplace.test/api/auth/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 401 when supabase user is missing", async () => {
    mocks.createClient.mockReturnValue({
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
    });
    const response = await PATCH(
      nextJsonRequest("/api/auth/profile", "PATCH", { name: "Alex" }),
    );
    expect(response.status).toBe(401);
  });

  test("updates account kind", async () => {
    mocks.updateAuthUserMetadata.mockResolvedValue({ user: authUser });
    mocks.upsertUserProfile.mockResolvedValue(undefined);
    const response = await PATCH(
      nextJsonRequest("/api/auth/profile", "PATCH", { accountKind: "owner" }),
    );
    expect(response.status).toBe(200);
    expect(mocks.upsertUserProfile).toHaveBeenCalled();
  });

  test("rejects unknown subscription tier field", async () => {
    const response = await PATCH(
      nextJsonRequest("/api/auth/profile", "PATCH", { subscriptionTier: "pro" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 when metadata update fails", async () => {
    mocks.updateAuthUserProfileMetadata.mockResolvedValue({
      error: "Invalid display name",
    });
    const response = await PATCH(
      nextJsonRequest("/api/auth/profile", "PATCH", { name: "Alex" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 when account kind metadata update fails", async () => {
    mocks.updateAuthUserMetadata.mockResolvedValue({
      error: "Metadata update blocked",
    });
    const response = await PATCH(
      nextJsonRequest("/api/auth/profile", "PATCH", { accountKind: "owner" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when account kind profile upsert fails", async () => {
    mocks.updateAuthUserMetadata.mockResolvedValue({ user: authUser });
    mocks.upsertUserProfile.mockRejectedValue(new Error("db down"));
    const response = await PATCH(
      nextJsonRequest("/api/auth/profile", "PATCH", { accountKind: "owner" }),
    );
    expect(response.status).toBe(500);
  });

  test("returns 403 when profile is banned", async () => {
    mocks.assertProfileNotBanned.mockResolvedValue({
      ok: false,
      response: Response.json(
        { error: "banned", code: "PROFILE_BANNED" },
        { status: 403 },
      ),
    });
    const response = await PATCH(
      nextJsonRequest("/api/auth/profile", "PATCH", { name: "Alex" }),
    );
    expect(response.status).toBe(403);
    expect(mocks.updateAuthUserProfileMetadata).not.toHaveBeenCalled();
  });
});
