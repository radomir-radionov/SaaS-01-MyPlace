import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

const accessMocks = vi.hoisted(() => ({
  requireShopperRole: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  listUserFavoriteKeys: vi.fn(),
  replaceUserFavoriteKeys: vi.fn(),
}));

const rateLimitMocks = vi.hoisted(() => ({
  enforceConsumerSyncRateLimits: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireShopperRole: accessMocks.requireShopperRole,
}));
vi.mock("@/domains/business/server/consumer-saved", () => ({
  CONSUMER_SAVED_UNAVAILABLE: "CONSUMER_SAVED_UNAVAILABLE",
  listUserFavoriteKeys: domainMocks.listUserFavoriteKeys,
  replaceUserFavoriteKeys: domainMocks.replaceUserFavoriteKeys,
}));
vi.mock("@/shared/lib/abuse/consumer-abuse-guards", () => ({
  enforceConsumerSyncRateLimits: rateLimitMocks.enforceConsumerSyncRateLimits,
}));

import { GET, PUT } from "./route";

function getRequest() {
  return new NextRequest("https://myplace.test/api/consumer/favorites");
}

describe("/api/consumer/favorites", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "client",
    });
    rateLimitMocks.enforceConsumerSyncRateLimits.mockResolvedValue(null);
    domainMocks.listUserFavoriteKeys.mockResolvedValue(["service:1:2"]);
    domainMocks.replaceUserFavoriteKeys.mockResolvedValue(["service:1:2"]);
  });

  test("GET returns 401 when unauthorized", async () => {
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await GET(getRequest());
    expect(response.status).toBe(401);
  });

  test("GET returns favorite keys", async () => {
    const response = await GET(getRequest());
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ keys: ["service:1:2"] });
  });

  test("GET returns 429 when rate limited", async () => {
    rateLimitMocks.enforceConsumerSyncRateLimits.mockResolvedValue(
      Response.json({ error: "Too many requests" }, { status: 429 }),
    );
    const response = await GET(getRequest());
    expect(response.status).toBe(429);
  });

  test("GET returns 503 when storage unavailable", async () => {
    domainMocks.listUserFavoriteKeys.mockRejectedValue(
      new Error("CONSUMER_SAVED_UNAVAILABLE"),
    );
    const response = await GET(getRequest());
    expect(response.status).toBe(503);
  });

  test("GET returns 500 on unexpected errors", async () => {
    domainMocks.listUserFavoriteKeys.mockRejectedValue(new Error("boom"));
    const response = await GET(getRequest());
    expect(response.status).toBe(500);
  });

  test("PUT replaces favorite keys", async () => {
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/favorites", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keys: ["service:1:2"] }),
      }),
    );
    expect(response.status).toBe(200);
    expect(domainMocks.replaceUserFavoriteKeys).toHaveBeenCalledWith(
      "user-1",
      ["service:1:2"],
    );
  });

  test("PUT returns 429 when rate limited", async () => {
    rateLimitMocks.enforceConsumerSyncRateLimits.mockResolvedValue(
      Response.json({ error: "Too many requests" }, { status: 429 }),
    );
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/favorites", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keys: ["service:1:2"] }),
      }),
    );
    expect(response.status).toBe(429);
    expect(domainMocks.replaceUserFavoriteKeys).not.toHaveBeenCalled();
  });

  test("PUT returns 400 for invalid body", async () => {
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/favorites", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keys: ["bad"] }),
      }),
    );
    expect(response.status).toBe(400);
  });

  test("PUT returns 503 when storage unavailable", async () => {
    domainMocks.replaceUserFavoriteKeys.mockRejectedValue(
      new Error("CONSUMER_SAVED_UNAVAILABLE"),
    );
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/favorites", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keys: ["service:1:2"] }),
      }),
    );
    expect(response.status).toBe(503);
  });

  test("PUT returns 500 on unexpected errors", async () => {
    domainMocks.replaceUserFavoriteKeys.mockRejectedValue(new Error("boom"));
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/favorites", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keys: ["service:1:2"] }),
      }),
    );
    expect(response.status).toBe(500);
  });
});
