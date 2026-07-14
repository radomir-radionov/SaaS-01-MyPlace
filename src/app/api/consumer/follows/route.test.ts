import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

const accessMocks = vi.hoisted(() => ({
  requireShopperRole: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  listUserFollowedSlugs: vi.fn(),
  replaceUserFollowedSlugs: vi.fn(),
}));

const rateLimitMocks = vi.hoisted(() => ({
  enforceConsumerSyncRateLimits: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireShopperRole: accessMocks.requireShopperRole,
}));
vi.mock("@/domains/business/server/consumer-saved", () => ({
  CONSUMER_SAVED_UNAVAILABLE: "CONSUMER_SAVED_UNAVAILABLE",
  listUserFollowedSlugs: domainMocks.listUserFollowedSlugs,
  replaceUserFollowedSlugs: domainMocks.replaceUserFollowedSlugs,
}));
vi.mock("@/shared/lib/abuse/consumer-abuse-guards", () => ({
  enforceConsumerSyncRateLimits: rateLimitMocks.enforceConsumerSyncRateLimits,
}));

import { GET, PUT } from "./route";

function getRequest() {
  return new NextRequest("https://myplace.test/api/consumer/follows");
}

describe("/api/consumer/follows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "client",
    });
    rateLimitMocks.enforceConsumerSyncRateLimits.mockResolvedValue(null);
    domainMocks.listUserFollowedSlugs.mockResolvedValue(["demo-salon"]);
    domainMocks.replaceUserFollowedSlugs.mockResolvedValue(["demo-salon"]);
  });

  test("GET returns 401 when unauthorized", async () => {
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await GET(getRequest());
    expect(response.status).toBe(401);
  });

  test("GET returns followed slugs", async () => {
    const response = await GET(getRequest());
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ slugs: ["demo-salon"] });
  });

  test("GET returns 429 when rate limited", async () => {
    rateLimitMocks.enforceConsumerSyncRateLimits.mockResolvedValue(
      Response.json({ error: "Too many requests" }, { status: 429 }),
    );
    const response = await GET(getRequest());
    expect(response.status).toBe(429);
  });

  test("GET returns 503 when storage unavailable", async () => {
    domainMocks.listUserFollowedSlugs.mockRejectedValue(
      new Error("CONSUMER_SAVED_UNAVAILABLE"),
    );
    const response = await GET(getRequest());
    expect(response.status).toBe(503);
  });

  test("GET returns 500 on unexpected errors", async () => {
    domainMocks.listUserFollowedSlugs.mockRejectedValue(new Error("boom"));
    const response = await GET(getRequest());
    expect(response.status).toBe(500);
  });

  test("PUT replaces followed slugs", async () => {
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/follows", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slugs: ["demo-salon"] }),
      }),
    );
    expect(response.status).toBe(200);
    expect(domainMocks.replaceUserFollowedSlugs).toHaveBeenCalledWith(
      "user-1",
      ["demo-salon"],
    );
  });

  test("PUT returns 429 when rate limited", async () => {
    rateLimitMocks.enforceConsumerSyncRateLimits.mockResolvedValue(
      Response.json({ error: "Too many requests" }, { status: 429 }),
    );
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/follows", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slugs: ["demo-salon"] }),
      }),
    );
    expect(response.status).toBe(429);
    expect(domainMocks.replaceUserFollowedSlugs).not.toHaveBeenCalled();
  });

  test("PUT returns 400 for invalid body", async () => {
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/follows", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slugs: [""] }),
      }),
    );
    expect(response.status).toBe(400);
  });

  test("PUT returns 503 when storage unavailable", async () => {
    domainMocks.replaceUserFollowedSlugs.mockRejectedValue(
      new Error("CONSUMER_SAVED_UNAVAILABLE"),
    );
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/follows", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slugs: ["demo-salon"] }),
      }),
    );
    expect(response.status).toBe(503);
  });

  test("PUT returns 500 on unexpected errors", async () => {
    domainMocks.replaceUserFollowedSlugs.mockRejectedValue(new Error("boom"));
    const response = await PUT(
      new NextRequest("https://myplace.test/api/consumer/follows", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slugs: ["demo-salon"] }),
      }),
    );
    expect(response.status).toBe(500);
  });
});
