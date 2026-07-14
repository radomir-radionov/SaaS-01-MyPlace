import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext, nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireShopperRole: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getBusinessById: vi.fn(),
  updateReviewForBusiness: vi.fn(),
  deleteReviewForBusiness: vi.fn(),
  revalidateBusinessPublicPages: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireShopperRole: accessMocks.requireShopperRole,
}));
vi.mock("@/domains/business/server", () => ({
  getBusinessById: domainMocks.getBusinessById,
  updateReviewForBusiness: domainMocks.updateReviewForBusiness,
  deleteReviewForBusiness: domainMocks.deleteReviewForBusiness,
  REVIEW_EDIT_EXPIRED_ERROR: "REVIEW_EDIT_WINDOW_EXPIRED",
  REVIEW_FORBIDDEN_ERROR: "REVIEW_FORBIDDEN",
  REVIEW_NOT_FOUND_ERROR: "REVIEW_NOT_FOUND",
}));
vi.mock("@/shared/lib/revalidation/public-catalog", () => ({
  revalidateBusinessPublicPages: domainMocks.revalidateBusinessPublicPages,
}));

import { DELETE, PATCH } from "./route";

const ctx = mockRouteContext({ id: "1", reviewId: "9" });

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

const validBody = {
  rating: 5,
  comment: "Great experience overall!",
};

describe("PATCH /api/businesses/:id/reviews/:reviewId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "client",
    });
    domainMocks.getBusinessById.mockResolvedValue(business);
    domainMocks.updateReviewForBusiness.mockResolvedValue({
      id: 9,
      ...validBody,
    });
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await PATCH(
      nextJsonRequest("/api/businesses/1/reviews/9", "PATCH", validBody),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("returns 400 for invalid ids", async () => {
    const response = await PATCH(
      nextJsonRequest("/api/businesses/bad/reviews/x", "PATCH", validBody),
      mockRouteContext({ id: "bad", reviewId: "x" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 404 when business is missing", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await PATCH(
      nextJsonRequest("/api/businesses/1/reviews/9", "PATCH", validBody),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("updates review", async () => {
    const response = await PATCH(
      nextJsonRequest("/api/businesses/1/reviews/9", "PATCH", validBody),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.updateReviewForBusiness).toHaveBeenCalledWith(
      1,
      9,
      expect.objectContaining(validBody),
      "user-1",
    );
    expect(domainMocks.revalidateBusinessPublicPages).toHaveBeenCalledWith(
      "demo-salon",
    );
  });

  test("returns 400 for invalid body", async () => {
    const response = await PATCH(
      nextJsonRequest("/api/businesses/1/reviews/9", "PATCH", {
        rating: 5,
        comment: "short",
      }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("rejects external review imageUrls", async () => {
    const response = await PATCH(
      nextJsonRequest("/api/businesses/1/reviews/9", "PATCH", {
        ...validBody,
        imageUrls: ["https://evil.example/photo.jpg"],
      }),
      ctx,
    );
    expect(response.status).toBe(400);
    expect(domainMocks.updateReviewForBusiness).not.toHaveBeenCalled();
  });

  test("returns 404 when review is missing", async () => {
    domainMocks.updateReviewForBusiness.mockRejectedValue(
      new Error("REVIEW_NOT_FOUND"),
    );
    const response = await PATCH(
      nextJsonRequest("/api/businesses/1/reviews/9", "PATCH", validBody),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 403 when review is forbidden", async () => {
    domainMocks.updateReviewForBusiness.mockRejectedValue(
      new Error("REVIEW_FORBIDDEN"),
    );
    const response = await PATCH(
      nextJsonRequest("/api/businesses/1/reviews/9", "PATCH", validBody),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 403 when edit window expired", async () => {
    domainMocks.updateReviewForBusiness.mockRejectedValue(
      new Error("REVIEW_EDIT_WINDOW_EXPIRED"),
    );
    const response = await PATCH(
      nextJsonRequest("/api/businesses/1/reviews/9", "PATCH", validBody),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 500 on unexpected failures", async () => {
    domainMocks.updateReviewForBusiness.mockRejectedValue(new Error("boom"));
    const response = await PATCH(
      nextJsonRequest("/api/businesses/1/reviews/9", "PATCH", validBody),
      ctx,
    );
    expect(response.status).toBe(500);
  });
});

describe("DELETE /api/businesses/:id/reviews/:reviewId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "client",
    });
    domainMocks.getBusinessById.mockResolvedValue(business);
    domainMocks.deleteReviewForBusiness.mockResolvedValue(undefined);
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await DELETE(
      nextJsonRequest("/api/businesses/1/reviews/9", "DELETE"),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("returns 400 for invalid ids", async () => {
    const response = await DELETE(
      nextJsonRequest("/api/businesses/bad/reviews/x", "DELETE"),
      mockRouteContext({ id: "bad", reviewId: "x" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 404 when business is missing", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await DELETE(
      nextJsonRequest("/api/businesses/1/reviews/9", "DELETE"),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("deletes review", async () => {
    const response = await DELETE(
      nextJsonRequest("/api/businesses/1/reviews/9", "DELETE"),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.deleteReviewForBusiness).toHaveBeenCalledWith(
      1,
      9,
      "user-1",
    );
    expect(domainMocks.revalidateBusinessPublicPages).toHaveBeenCalledWith(
      "demo-salon",
    );
  });

  test("returns 404 when review is missing", async () => {
    domainMocks.deleteReviewForBusiness.mockRejectedValue(
      new Error("REVIEW_NOT_FOUND"),
    );
    const response = await DELETE(
      nextJsonRequest("/api/businesses/1/reviews/9", "DELETE"),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 403 when review is forbidden", async () => {
    domainMocks.deleteReviewForBusiness.mockRejectedValue(
      new Error("REVIEW_FORBIDDEN"),
    );
    const response = await DELETE(
      nextJsonRequest("/api/businesses/1/reviews/9", "DELETE"),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 500 on unexpected failures", async () => {
    domainMocks.deleteReviewForBusiness.mockRejectedValue(new Error("boom"));
    const response = await DELETE(
      nextJsonRequest("/api/businesses/1/reviews/9", "DELETE"),
      ctx,
    );
    expect(response.status).toBe(500);
  });
});
