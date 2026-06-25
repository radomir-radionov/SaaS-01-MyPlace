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
    createBepaidSubscription: vi.fn(),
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
  createBepaidSubscription: mocks.createBepaidSubscription,
  BepaidApiError: mocks.BepaidApiError,
}));
vi.mock("@/domains/billing/server/profile-billing", () => ({
  BillingPersistenceError: mocks.BillingPersistenceError,
}));
vi.mock("@/domains/billing/server/subscription-sync", () => ({
  syncBepaidSubscription: mocks.syncBepaidSubscription,
}));

import { POST } from "./route";

const sessionUser = {
  id: "user-1",
  email: "owner@example.com",
  user_metadata: { account_kind: "owner" },
};

describe("POST /api/billing/checkout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue(sessionUser);
    mocks.readRoleFromUserMetadata.mockReturnValue("owner");
    mocks.getOrCreateUserProfile.mockResolvedValue({
      userId: "user-1",
      role: "owner",
      subscriptionTier: "free",
      createdAt: "",
      updatedAt: "",
    });
    mocks.createBepaidSubscription.mockResolvedValue({
      id: "sbs_123",
      state: "redirecting",
      redirect_url: "https://checkout.bepaid.by/v2/checkout?token=abc",
      plan: { id: "pln_monthly" },
      customer: { id: "cst_123" },
      additional_data: { userId: "user-1" },
    });
  });

  test("returns 401 without session", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await POST(
      nextJsonRequest("/api/billing/checkout", "POST", {
        period: "monthly",
        locale: "en",
      }),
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
      nextJsonRequest("/api/billing/checkout", "POST", {
        period: "monthly",
        locale: "en",
      }),
    );
    expect(response.status).toBe(403);
  });

  test("creates a bePaid subscription checkout", async () => {
    const response = await POST(
      nextJsonRequest("/api/billing/checkout", "POST", {
        period: "monthly",
        locale: "en",
      }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      url: "https://checkout.bepaid.by/v2/checkout?token=abc",
    });
    expect(mocks.createBepaidSubscription).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        email: "owner@example.com",
        period: "monthly",
        locale: "en",
        notificationUrl: "https://myplace.test/api/billing/webhook",
      }),
    );
    expect(mocks.syncBepaidSubscription).toHaveBeenCalledWith(
      expect.objectContaining({ id: "sbs_123" }),
      "user-1",
    );
  });

  test("returns 503 when bePaid config is missing", async () => {
    mocks.createBepaidSubscription.mockRejectedValue(
      new mocks.BepaidConfigError("missing_credentials", "missing"),
    );
    const response = await POST(
      nextJsonRequest("/api/billing/checkout", "POST", {
        period: "monthly",
        locale: "en",
      }),
    );
    expect(response.status).toBe(503);
  });

  test("returns 400 for invalid JSON body", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid checkout payload", async () => {
    const response = await POST(
      nextJsonRequest("/api/billing/checkout", "POST", {
        period: "weekly",
        locale: "en",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when bePaid omits redirect url", async () => {
    mocks.createBepaidSubscription.mockResolvedValue({
      id: "sbs_123",
      state: "redirecting",
      redirect_url: null,
      plan: { id: "pln_monthly" },
      customer: { id: "cst_123" },
    });
    const response = await POST(
      nextJsonRequest("/api/billing/checkout", "POST", {
        period: "monthly",
        locale: "en",
      }),
    );
    expect(response.status).toBe(500);
  });

  test("returns 400 when bePaid rejects checkout input", async () => {
    mocks.createBepaidSubscription.mockRejectedValue(
      new mocks.BepaidApiError("invalid", 422),
    );
    const response = await POST(
      nextJsonRequest("/api/billing/checkout", "POST", {
        period: "monthly",
        locale: "en",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 502 when bePaid checkout request fails", async () => {
    mocks.createBepaidSubscription.mockRejectedValue(
      new mocks.BepaidApiError("upstream", 500),
    );
    const response = await POST(
      nextJsonRequest("/api/billing/checkout", "POST", {
        period: "monthly",
        locale: "en",
      }),
    );
    expect(response.status).toBe(502);
  });

  test("returns 503 when billing persistence fails", async () => {
    mocks.syncBepaidSubscription.mockRejectedValue(
      new mocks.BillingPersistenceError("db unavailable"),
    );
    const response = await POST(
      nextJsonRequest("/api/billing/checkout", "POST", {
        period: "monthly",
        locale: "en",
      }),
    );
    expect(response.status).toBe(503);
  });

  test("returns 500 on unexpected checkout failure", async () => {
    mocks.createBepaidSubscription.mockRejectedValue(new Error("boom"));
    const response = await POST(
      nextJsonRequest("/api/billing/checkout", "POST", {
        period: "monthly",
        locale: "en",
      }),
    );
    expect(response.status).toBe(500);
  });
});
