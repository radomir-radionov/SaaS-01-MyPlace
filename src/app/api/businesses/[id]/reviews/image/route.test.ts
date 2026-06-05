import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireShopperRole: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getBusinessById: vi.fn(),
  uploadReviewImage: vi.fn(),
  getSupabaseAdmin: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireShopperRole: accessMocks.requireShopperRole,
}));
vi.mock("@/domains/business/server", () => ({
  getBusinessById: domainMocks.getBusinessById,
  uploadReviewImage: domainMocks.uploadReviewImage,
}));
vi.mock("@/shared/lib/supabase/supabase-server", () => ({
  getSupabaseAdmin: domainMocks.getSupabaseAdmin,
}));

import { POST } from "./route";

const ctx = mockRouteContext({ id: "1" });

const business = {
  id: 1,
  slug: "demo-cafe",
  name: "Demo Cafe",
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

function imageRequest(file?: File) {
  const form = new FormData();
  if (file) form.set("file", file);
  return new Request("https://myplace.test/api/businesses/1/reviews/image", {
    method: "POST",
    body: form,
  });
}

describe("POST /api/businesses/:id/reviews/image", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "client",
    });
    domainMocks.getBusinessById.mockResolvedValue(business);
    domainMocks.getSupabaseAdmin.mockReturnValue({});
    domainMocks.uploadReviewImage.mockResolvedValue("https://cdn.test/review.png");
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await POST(imageRequest(), ctx);
    expect(response.status).toBe(401);
  });

  test("uploads review image", async () => {
    const file = new File([new Uint8Array([1, 2, 3])], "review.png", {
      type: "image/png",
    });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(200);
    expect(domainMocks.uploadReviewImage).toHaveBeenCalled();
  });

  test("returns 400 for invalid business id", async () => {
    const file = new File([new Uint8Array([1])], "review.png", { type: "image/png" });
    const response = await POST(
      imageRequest(file),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 404 when business missing", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const file = new File([new Uint8Array([1])], "review.png", { type: "image/png" });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(404);
  });

  test("returns 503 when supabase unavailable", async () => {
    domainMocks.getSupabaseAdmin.mockReturnValue(null);
    const file = new File([new Uint8Array([1])], "review.png", { type: "image/png" });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(503);
  });

  test("returns 400 when file missing", async () => {
    const response = await POST(imageRequest(), ctx);
    expect(response.status).toBe(400);
  });

  test("returns 400 for unsupported mime type", async () => {
    const file = new File([new Uint8Array([1])], "review.gif", {
      type: "image/gif",
    });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid image type from upload", async () => {
    domainMocks.uploadReviewImage.mockRejectedValue(new Error("INVALID_IMAGE_TYPE"));
    const file = new File([new Uint8Array([1])], "review.png", { type: "image/png" });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(400);
  });

  test("returns 500 for unexpected upload failures", async () => {
    domainMocks.uploadReviewImage.mockRejectedValue(new Error("storage down"));
    const file = new File([new Uint8Array([1])], "review.png", { type: "image/png" });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(500);
  });

  test("returns 400 when image is too large", async () => {
    domainMocks.uploadReviewImage.mockRejectedValue(new Error("IMAGE_TOO_LARGE"));
    const file = new File([new Uint8Array([1])], "review.png", { type: "image/png" });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(400);
  });
});
