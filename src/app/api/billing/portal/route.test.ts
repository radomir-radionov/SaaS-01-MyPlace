import { beforeEach, describe, expect, test, vi } from "vitest";

import { nextJsonRequest } from "@/test/route-handler-helpers";

const mocks = vi.hoisted(() => {
  class BepaidConfigError extends Error {
    constructor(
      public readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  class BillingPersistenceError extends Error {}
  class BepaidApiError extends Error {
    constructor(
      message: string,
      public readonly status: number,
    ) {
      super(message);
    }
  }
  return {
    BepaidConfigError,
    BillingPersistenceError,
    BepaidApiError,
    getSessionUser: vi.fn(),
    getOrCreateUserProfile: vi.fn(),
    readRoleFromUserMetadata: vi.fn(),
    cancelBepaidSubscription: vi.fn(),
    syncBepaidSubscription: vi.fn(),
  };
});

vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/domains/auth/server/user-profile", () => ({
  getOrCreateUserProfile: mocks.getOrCreateUserProfile,
  readRoleFromUserMetadata: mocks.readRoleFromUserMetadata,
}));
vi.mock("@/domains/billing/server/bepaid-config", () => ({
  BepaidConfigError: mocks.BepaidConfigError,
}));
vi.mock("@/domains/billing/server/bepaid-client", () => ({
  cancelBepaidSubscription: mocks.cancelBepaidSubscription,
  BepaidApiError: mocks.BepaidApiError,
}));
vi.mock("@/domains/billing/server/profile-billing", () => ({
  BillingPersistenceError: mocks.BillingPersistenceError,
}));
vi.mock("@/domains/billing/server/subscription-sync", () => ({
  syncBepaidSubscription: mocks.syncBepaidSubscription,
}));

import { POST } from "./route";

describe("POST /api/billing/portal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue({
      id: "user-1",
      user_metadata: { account_kind: "owner" },
    });
    mocks.readRoleFromUserMetadata.mockReturnValue("owner");
    mocks.getOrCreateUserProfile.mockResolvedValue({
      userId: "user-1",
      role: "owner",
      subscriptionTier: "pro",
      bepaidSubscriptionId: "sbs_123",
      createdAt: "",
      updatedAt: "",
    });
    mocks.cancelBepaidSubscription.mockResolvedValue({
      id: "sbs_123",
      state: "canceled",
      plan: { id: "pln_monthly" },
      customer: { id: "cst_123" },
    });
  });

  test("returns 401 without session", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await POST(
      nextJsonRequest("/api/billing/portal", "POST", { locale: "en" }),
    );
    expect(response.status).toBe(401);
  });

  test("returns 403 for non-owner accounts", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue({
      userId: "user-1",
      role: "client",
      subscriptionTier: "free",
      createdAt: "",
      updatedAt: "",
    });
    const response = await POST(
      nextJsonRequest("/api/billing/portal", "POST", { locale: "en" }),
    );
    expect(response.status).toBe(403);
  });

  test("returns 400 when no bePaid subscription is attached", async () => {
    mocks.getOrCreateUserProfile.mockResolvedValue({
      userId: "user-1",
      role: "owner",
      subscriptionTier: "free",
      bepaidSubscriptionId: null,
      createdAt: "",
      updatedAt: "",
    });
    const response = await POST(
      nextJsonRequest("/api/billing/portal", "POST", { locale: "en" }),
    );
    expect(response.status).toBe(400);
  });

  test("cancels a bePaid subscription", async () => {
    const response = await POST(
      nextJsonRequest("/api/billing/portal", "POST", { locale: "en" }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      url: "https://myplace.test/pricing?billing=cancelled",
    });
    expect(mocks.cancelBepaidSubscription).toHaveBeenCalledWith("sbs_123");
    expect(mocks.syncBepaidSubscription).toHaveBeenCalledWith(
      expect.objectContaining({ state: "canceled" }),
      "user-1",
    );
  });

  test("returns 503 when bePaid config is missing", async () => {
    mocks.cancelBepaidSubscription.mockRejectedValue(
      new mocks.BepaidConfigError("missing_credentials", "missing"),
    );
    const response = await POST(
      nextJsonRequest("/api/billing/portal", "POST", { locale: "en" }),
    );
    expect(response.status).toBe(503);
  });

  test("returns 400 for invalid JSON body", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/billing/portal", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid locale", async () => {
    const response = await POST(
      nextJsonRequest("/api/billing/portal", "POST", { locale: "de" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 when bePaid rejects cancel request", async () => {
    mocks.cancelBepaidSubscription.mockRejectedValue(
      new mocks.BepaidApiError("invalid", 422),
    );
    const response = await POST(
      nextJsonRequest("/api/billing/portal", "POST", { locale: "en" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 502 when bePaid cancel request fails", async () => {
    mocks.cancelBepaidSubscription.mockRejectedValue(
      new mocks.BepaidApiError("upstream", 500),
    );
    const response = await POST(
      nextJsonRequest("/api/billing/portal", "POST", { locale: "en" }),
    );
    expect(response.status).toBe(502);
  });

  test("returns 503 when billing persistence fails", async () => {
    mocks.syncBepaidSubscription.mockRejectedValue(
      new mocks.BillingPersistenceError("db unavailable"),
    );
    const response = await POST(
      nextJsonRequest("/api/billing/portal", "POST", { locale: "en" }),
    );
    expect(response.status).toBe(503);
  });

  test("returns 500 on unexpected portal failure", async () => {
    mocks.cancelBepaidSubscription.mockRejectedValue(new Error("boom"));
    const response = await POST(
      nextJsonRequest("/api/billing/portal", "POST", { locale: "en" }),
    );
    expect(response.status).toBe(500);
  });
});
