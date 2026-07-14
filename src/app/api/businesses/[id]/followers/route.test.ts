import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireShopperRole: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getBusinessById: vi.fn(),
  getBusinessFollowersCount: vi.fn(),
  followBusinessByFingerprint: vi.fn(),
  unfollowBusinessByFingerprint: vi.fn(),
  getRequestFingerprint: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireShopperRole: accessMocks.requireShopperRole,
}));
vi.mock("@/domains/business/server", () => ({
  getBusinessById: domainMocks.getBusinessById,
}));
vi.mock("@/domains/business/server/follows", () => ({
  getBusinessFollowersCount: domainMocks.getBusinessFollowersCount,
  followBusinessByFingerprint: domainMocks.followBusinessByFingerprint,
  unfollowBusinessByFingerprint: domainMocks.unfollowBusinessByFingerprint,
  getRequestFingerprint: domainMocks.getRequestFingerprint,
  BUSINESS_FOLLOWS_UNAVAILABLE: "BUSINESS_FOLLOWS_UNAVAILABLE",
}));

import { DELETE, GET, POST } from "./route";

const ctx = mockRouteContext({ id: "1" });

const business = {
  id: 1,
  slug: "demo-salon",
  name: "Demo Salon",
  email: "cafe@example.com",
  password: "secret",
  description: "Desc",
  category: "Food",
  address: "Addr",
  phone: "123",
  businessHours: null,
  logo: null,
  banner: null,
  instagram: null,
  telegram: null,
  socialLinks: null,
  catalogCategories: null,
  pageActive: true,
};

describe("GET /api/businesses/:id/followers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getBusinessById.mockResolvedValue(business);
    domainMocks.getBusinessFollowersCount.mockResolvedValue(3);
  });

  test("returns follower count", async () => {
    const response = await GET(
      new Request("https://myplace.test/api/businesses/1/followers"),
      ctx,
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { count: number };
    expect(body.count).toBe(3);
  });

  test("returns 404 when business missing", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await GET(
      new Request("https://myplace.test/api/businesses/1/followers"),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 400 for invalid business id", async () => {
    const response = await GET(
      new Request("https://myplace.test/api/businesses/bad/followers"),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 404 when business is missing", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await GET(
      new Request("https://myplace.test/api/businesses/1/followers"),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 500 when count lookup fails", async () => {
    domainMocks.getBusinessFollowersCount.mockRejectedValue(new Error("db down"));
    const response = await GET(
      new Request("https://myplace.test/api/businesses/1/followers"),
      ctx,
    );
    expect(response.status).toBe(500);
  });
});

describe("POST /api/businesses/:id/followers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "client",
    });
    domainMocks.getBusinessById.mockResolvedValue(business);
    domainMocks.getRequestFingerprint.mockReturnValue("fp-1");
    domainMocks.followBusinessByFingerprint.mockResolvedValue(undefined);
    domainMocks.getBusinessFollowersCount.mockResolvedValue(4);
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/followers", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("follows business", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/followers", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.followBusinessByFingerprint).toHaveBeenCalled();
  });

  test("returns 404 when business missing", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/followers", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 500 when follow fails unexpectedly", async () => {
    domainMocks.followBusinessByFingerprint.mockRejectedValue(new Error("db down"));
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/followers", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(500);
  });

  test("returns 503 when follows table is unavailable", async () => {
    domainMocks.followBusinessByFingerprint.mockRejectedValue(
      new Error("BUSINESS_FOLLOWS_UNAVAILABLE"),
    );
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/followers", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(503);
  });
});

describe("DELETE /api/businesses/:id/followers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "client",
    });
    domainMocks.getBusinessById.mockResolvedValue(business);
    domainMocks.getRequestFingerprint.mockReturnValue("fp-1");
    domainMocks.unfollowBusinessByFingerprint.mockResolvedValue(undefined);
    domainMocks.getBusinessFollowersCount.mockResolvedValue(2);
  });

  test("unfollows business", async () => {
    const response = await DELETE(
      new Request("https://myplace.test/api/businesses/1/followers", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.unfollowBusinessByFingerprint).toHaveBeenCalled();
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await DELETE(
      new Request("https://myplace.test/api/businesses/1/followers", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("returns 404 when business is missing", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await DELETE(
      new Request("https://myplace.test/api/businesses/1/followers", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 500 when unfollow fails unexpectedly", async () => {
    domainMocks.unfollowBusinessByFingerprint.mockRejectedValue(new Error("db down"));
    const response = await DELETE(
      new Request("https://myplace.test/api/businesses/1/followers", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(response.status).toBe(500);
  });

  test("returns 503 when follows table is unavailable", async () => {
    domainMocks.unfollowBusinessByFingerprint.mockRejectedValue(
      new Error("BUSINESS_FOLLOWS_UNAVAILABLE"),
    );
    const response = await DELETE(
      new Request("https://myplace.test/api/businesses/1/followers", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(response.status).toBe(503);
  });
});
