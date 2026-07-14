import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

import { mockRouteContext, nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireShopperRole: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getReviewStats: vi.fn(),
  getReviewsForBusiness: vi.fn(),
  getBusinessById: vi.fn(),
  createReviewForBusiness: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireShopperRole: accessMocks.requireShopperRole,
}));
vi.mock("@/domains/business/server", () => ({
  getReviewStats: domainMocks.getReviewStats,
  getReviewsForBusiness: domainMocks.getReviewsForBusiness,
  getBusinessById: domainMocks.getBusinessById,
  createReviewForBusiness: domainMocks.createReviewForBusiness,
  DUPLICATE_REVIEW_ERROR: "DUPLICATE_REVIEW_WITHIN_WINDOW",
}));

import { GET, POST } from "./route";

const ctx = mockRouteContext({ id: "1" });

afterEach(() => {
  vi.unstubAllEnvs();
});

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

describe("GET /api/businesses/:id/reviews", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getReviewStats.mockResolvedValue({
      averageRating: 4.5,
      totalCount: 2,
    });
    domainMocks.getReviewsForBusiness.mockResolvedValue([]);
  });

  test("returns reviews", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/businesses/1/reviews"),
      ctx,
    );
    expect(response.status).toBe(200);
  });

  test("returns 400 for invalid id", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/businesses/bad/reviews"),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid review scope values", async () => {
    const response = await GET(
      new NextRequest(
        "http://localhost/api/businesses/1/reviews?itemKind=bad&itemId=9",
      ),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 when only one scope param is provided", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/businesses/1/reviews?itemKind=service"),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when listing fails", async () => {
    domainMocks.getReviewStats.mockRejectedValue(new Error("db down"));
    const response = await GET(
      new NextRequest("http://localhost/api/businesses/1/reviews"),
      ctx,
    );
    expect(response.status).toBe(500);
  });

  test("passes item scope and pagination params", async () => {
    const response = await GET(
      new NextRequest(
        "http://localhost/api/businesses/1/reviews?itemKind=service&itemId=9&sort=highest&limit=10&offset=5",
      ),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.getReviewsForBusiness).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        sort: "highest",
        limit: 10,
        offset: 5,
        scope: { itemKind: "service", itemId: 9 },
      }),
    );
  });
});

describe("POST /api/businesses/:id/reviews", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "client",
    });
    domainMocks.getBusinessById.mockResolvedValue(business);
    domainMocks.createReviewForBusiness.mockResolvedValue({
      id: 1,
      rating: 5,
      comment: "Great experience overall!",
    });
  });

  test("returns 400 for invalid business id", async () => {
    const response = await POST(
      nextJsonRequest("/api/businesses/bad/reviews", "POST", {
        rating: 5,
        comment: "Great experience overall!",
      }),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews", "POST", {
        rating: 5,
        comment: "Great experience overall!",
      }),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("creates review", async () => {
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews", "POST", {
        rating: 5,
        comment: "Great experience overall!",
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.createReviewForBusiness).toHaveBeenCalled();
  });

  test("rejects external review imageUrls", async () => {
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews", "POST", {
        rating: 5,
        comment: "Great experience overall!",
        imageUrls: ["https://evil.example/photo.jpg"],
      }),
      ctx,
    );
    expect(response.status).toBe(400);
    expect(domainMocks.createReviewForBusiness).not.toHaveBeenCalled();
  });

  test("accepts review-images bucket URLs for this business", async () => {
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews", "POST", {
        rating: 5,
        comment: "Great experience overall!",
        imageUrls: [
          "https://xyz.supabase.co/storage/v1/object/public/review-images/1/abc.jpg",
        ],
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.createReviewForBusiness).toHaveBeenCalled();
  });

  test("blocks locally prohibited review text before create", async () => {
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews", "POST", {
        rating: 5,
        comment: "This place is сука awful",
      }),
      ctx,
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.code).toBe("CONTENT_BLOCKED");
    expect(domainMocks.createReviewForBusiness).not.toHaveBeenCalled();
  });

  test("returns 404 when business is missing", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews", "POST", {
        rating: 5,
        comment: "Great experience overall!",
      }),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 400 for invalid review payload", async () => {
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews", "POST", {
        rating: 0,
        comment: "short",
      }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("returns 404 when review target item is missing", async () => {
    domainMocks.createReviewForBusiness.mockRejectedValue(
      new Error("Review target item not found"),
    );
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews", "POST", {
        rating: 5,
        comment: "Great experience overall!",
        itemKind: "service",
        itemId: 99,
      }),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 500 when create fails unexpectedly", async () => {
    domainMocks.createReviewForBusiness.mockRejectedValue(new Error("db down"));
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews", "POST", {
        rating: 5,
        comment: "Great experience overall!",
      }),
      ctx,
    );
    expect(response.status).toBe(500);
  });

  test("returns 429 for duplicate fingerprint submissions", async () => {
    domainMocks.createReviewForBusiness.mockRejectedValue(
      new Error("DUPLICATE_REVIEW_WITHIN_WINDOW"),
    );
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews", "POST", {
        rating: 5,
        comment: "Great experience overall!",
      }),
      ctx,
    );
    expect(response.status).toBe(429);
  });
});
