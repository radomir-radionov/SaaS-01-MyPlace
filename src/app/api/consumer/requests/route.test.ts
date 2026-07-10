import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

const accessMocks = vi.hoisted(() => ({
  requireShopperRole: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  listUserRequestKeys: vi.fn(),
  getUserActiveRequestKey: vi.fn(),
  replaceUserRequestKeys: vi.fn(),
}));

const rateLimitMocks = vi.hoisted(() => ({
  enforceConsumerSyncRateLimits: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireShopperRole: accessMocks.requireShopperRole,
}));
vi.mock("@/domains/business/server/consumer-saved", () => ({
  CONSUMER_SAVED_UNAVAILABLE: "CONSUMER_SAVED_UNAVAILABLE",
  listUserRequestKeys: domainMocks.listUserRequestKeys,
  getUserActiveRequestKey: domainMocks.getUserActiveRequestKey,
  replaceUserRequestKeys: domainMocks.replaceUserRequestKeys,
}));
vi.mock("@/shared/lib/abuse/consumer-abuse-guards", () => ({
  enforceConsumerSyncRateLimits: rateLimitMocks.enforceConsumerSyncRateLimits,
}));

import { GET, PUT } from "./route";

function getRequest() {
  return new NextRequest("https://myplace.test/api/consumer/requests");
}

describe("/api/consumer/requests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "client",
    });
    rateLimitMocks.enforceConsumerSyncRateLimits.mockResolvedValue(null);
    domainMocks.listUserRequestKeys.mockResolvedValue(["service:1:2"]);
    domainMocks.getUserActiveRequestKey.mockResolvedValue("service:1:2");
    domainMocks.replaceUserRequestKeys.mockResolvedValue({
      keys: ["service:1:2"],
      activeItemKey: "service:1:2",
    });
  });

  test("GET returns 401 when unauthorized", async () => {
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await GET(getRequest());
    expect(response.status).toBe(401);
  });

  test("GET returns request keys", async () => {
    const response = await GET(getRequest());
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      keys: ["service:1:2"],
      activeItemKey: "service:1:2",
    });
  });

  test("GET returns 429 when rate limited", async () => {
    rateLimitMocks.enforceConsumerSyncRateLimits.mockResolvedValue(
      Response.json({ error: "Too many requests" }, { status: 429 }),
    );
    const response = await GET(getRequest());
    expect(response.status).toBe(429);
  });

  test("GET returns 503 when storage unavailable", async () => {
    domainMocks.listUserRequestKeys.mockRejectedValue(
      new Error("CONSUMER_SAVED_UNAVAILABLE"),
    );
    const response = await GET(getRequest());
    expect(response.status).toBe(503);
  });

  test("GET returns 500 on unexpected errors", async () => {
    domainMocks.listUserRequestKeys.mockRejectedValue(new Error("boom"));
    const response = await GET(getRequest());
    expect(response.status).toBe(500);
  });

  test("PUT replaces request keys", async () => {
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/requests", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          keys: ["service:1:2"],
          activeItemKey: "service:1:2",
        }),
      }),
    );
    expect(response.status).toBe(200);
    expect(domainMocks.replaceUserRequestKeys).toHaveBeenCalledWith(
      "user-1",
      ["service:1:2"],
      "service:1:2",
    );
  });

  test("PUT returns 429 when rate limited", async () => {
    rateLimitMocks.enforceConsumerSyncRateLimits.mockResolvedValue(
      Response.json({ error: "Too many requests" }, { status: 429 }),
    );
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/requests", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keys: ["service:1:2"] }),
      }),
    );
    expect(response.status).toBe(429);
    expect(domainMocks.replaceUserRequestKeys).not.toHaveBeenCalled();
  });

  test("PUT returns 400 for invalid body", async () => {
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/requests", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keys: ["bad"] }),
      }),
    );
    expect(response.status).toBe(400);
  });

  test("PUT returns 503 when storage unavailable", async () => {
    domainMocks.replaceUserRequestKeys.mockRejectedValue(
      new Error("CONSUMER_SAVED_UNAVAILABLE"),
    );
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/requests", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keys: ["service:1:2"] }),
      }),
    );
    expect(response.status).toBe(503);
  });

  test("PUT returns 500 on unexpected errors", async () => {
    domainMocks.replaceUserRequestKeys.mockRejectedValue(new Error("boom"));
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/requests", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keys: ["service:1:2"] }),
      }),
    );
    expect(response.status).toBe(500);
  });
});
