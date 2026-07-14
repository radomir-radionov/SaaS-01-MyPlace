import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext, nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireBusinessAccess: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getBusinessById: vi.fn(),
  replyToReviewAsOwner: vi.fn(),
  revalidateBusinessPublicPages: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireBusinessAccess: accessMocks.requireBusinessAccess,
}));
vi.mock("@/domains/business/server", () => ({
  getBusinessById: domainMocks.getBusinessById,
  replyToReviewAsOwner: domainMocks.replyToReviewAsOwner,
  REVIEW_FORBIDDEN_ERROR: "REVIEW_FORBIDDEN",
  REVIEW_NOT_FOUND_ERROR: "REVIEW_NOT_FOUND",
}));
vi.mock("@/shared/lib/revalidation/public-catalog", () => ({
  revalidateBusinessPublicPages: domainMocks.revalidateBusinessPublicPages,
}));

import { POST } from "./route";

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

const validBody = { reply: "Thanks for visiting — glad you enjoyed it!" };

describe("POST /api/businesses/:id/reviews/:reviewId/reply", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "owner-1",
      role: "owner",
    });
    domainMocks.getBusinessById.mockResolvedValue(business);
    domainMocks.replyToReviewAsOwner.mockResolvedValue({
      id: 9,
      ownerReply: validBody.reply,
    });
  });

  test("returns 401/403 when unauthorized", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews/9/reply", "POST", validBody),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 400 for invalid ids", async () => {
    const response = await POST(
      nextJsonRequest("/api/businesses/bad/reviews/x/reply", "POST", validBody),
      mockRouteContext({ id: "bad", reviewId: "x" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 404 when business is missing", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews/9/reply", "POST", validBody),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 400 for invalid body", async () => {
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews/9/reply", "POST", {
        reply: "",
      }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("replies to review", async () => {
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews/9/reply", "POST", validBody),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(accessMocks.requireBusinessAccess).toHaveBeenCalledWith(
      1,
      "update_business",
    );
    expect(domainMocks.replyToReviewAsOwner).toHaveBeenCalledWith(
      1,
      9,
      "owner-1",
      validBody.reply,
    );
    expect(domainMocks.revalidateBusinessPublicPages).toHaveBeenCalledWith(
      "demo-salon",
    );
  });

  test("returns 404 when review is missing", async () => {
    domainMocks.replyToReviewAsOwner.mockRejectedValue(
      new Error("REVIEW_NOT_FOUND"),
    );
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews/9/reply", "POST", validBody),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 403 when reply is forbidden", async () => {
    domainMocks.replyToReviewAsOwner.mockRejectedValue(
      new Error("REVIEW_FORBIDDEN"),
    );
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews/9/reply", "POST", validBody),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 500 on unexpected failures", async () => {
    domainMocks.replyToReviewAsOwner.mockRejectedValue(new Error("boom"));
    const response = await POST(
      nextJsonRequest("/api/businesses/1/reviews/9/reply", "POST", validBody),
      ctx,
    );
    expect(response.status).toBe(500);
  });
});
