import { beforeEach, describe, expect, test, vi } from "vitest";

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
  return {
    BepaidConfigError,
    BillingPersistenceError,
    getBepaidPublicKey: vi.fn(),
    syncBepaidSubscription: vi.fn(),
    verify: vi.fn(),
  };
});

vi.mock("node:crypto", () => ({
  default: {
    createVerify: vi.fn(() => ({
      update: vi.fn(),
      end: vi.fn(),
      verify: mocks.verify,
    })),
  },
}));
vi.mock("@/domains/billing/server/bepaid-config", () => ({
  getBepaidPublicKey: mocks.getBepaidPublicKey,
  BepaidConfigError: mocks.BepaidConfigError,
}));
vi.mock("@/domains/billing/server/profile-billing", () => ({
  BillingPersistenceError: mocks.BillingPersistenceError,
}));
vi.mock("@/domains/billing/server/subscription-sync", () => ({
  syncBepaidSubscription: mocks.syncBepaidSubscription,
}));

import { POST } from "./route";

function bepaidWebhookRequest(body = JSON.stringify({ id: "sbs_123", state: "active" })) {
  return new Request("https://myplace.test/api/billing/webhook", {
    method: "POST",
    headers: { "content-signature": "signature" },
    body,
  });
}

describe("POST /api/billing/webhook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getBepaidPublicKey.mockReturnValue("public-key");
    mocks.verify.mockReturnValue(true);
  });

  test("returns 400 without bePaid signature", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/billing/webhook", {
        method: "POST",
        body: "{}",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 when signature verification fails", async () => {
    mocks.verify.mockReturnValue(false);
    const response = await POST(bepaidWebhookRequest());
    expect(response.status).toBe(400);
  });

  test("syncs subscription notifications", async () => {
    const subscription = {
      id: "sbs_123",
      state: "active",
      plan: { id: "pln_monthly" },
      customer: { id: "cst_123" },
    };
    const response = await POST(bepaidWebhookRequest(JSON.stringify(subscription)));
    expect(response.status).toBe(200);
    expect(mocks.syncBepaidSubscription).toHaveBeenCalledWith(subscription);
  });

  test("ignores non-subscription payloads", async () => {
    const response = await POST(bepaidWebhookRequest(JSON.stringify({ ok: true })));
    expect(response.status).toBe(200);
    expect(mocks.syncBepaidSubscription).not.toHaveBeenCalled();
  });

  test("returns 503 when webhook config is missing", async () => {
    mocks.getBepaidPublicKey.mockImplementation(() => {
      throw new mocks.BepaidConfigError("missing_public_key", "missing");
    });
    const response = await POST(bepaidWebhookRequest());
    expect(response.status).toBe(503);
  });

  test("returns 400 for invalid webhook JSON", async () => {
    const response = await POST(bepaidWebhookRequest("{"));
    expect(response.status).toBe(400);
  });

  test("returns 503 when billing persistence fails", async () => {
    mocks.syncBepaidSubscription.mockRejectedValue(
      new mocks.BillingPersistenceError("db unavailable"),
    );
    const response = await POST(bepaidWebhookRequest());
    expect(response.status).toBe(503);
  });

  test("returns 500 on unexpected webhook failure", async () => {
    mocks.syncBepaidSubscription.mockRejectedValue(new Error("boom"));
    const response = await POST(bepaidWebhookRequest());
    expect(response.status).toBe(500);
  });
});
