import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireShopperRole: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getBusinessById: vi.fn(),
  uploadReviewImage: vi.fn(),
  getSupabaseAdmin: vi.fn(),
}));

const nsfwMocks = vi.hoisted(() => ({
  classifyImageBuffer: vi.fn(),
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
vi.mock("@/shared/lib/moderation/nsfw-image", () => ({
  classifyImageBuffer: nsfwMocks.classifyImageBuffer,
}));
vi.mock("@/shared/lib/abuse/content-abuse-guards", () => ({
  enforceImageUploadRateLimits: vi.fn().mockResolvedValue(null),
}));

import { POST } from "./route";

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

/** Minimal valid PNG signature so magic-byte checks pass. */
const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
]);

function pngFile(name = "review.png") {
  return new File([PNG_BYTES], name, { type: "image/png" });
}

function imageRequest(file?: File) {
  const form = new FormData();
  if (file) form.set("file", file);
  return new Request("https://myplace.test/api/businesses/1/reviews/image", {
    method: "POST",
    body: form,
  });
}

describe("POST /api/businesses/:id/reviews/image", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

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
    nsfwMocks.classifyImageBuffer.mockResolvedValue({
      flagged: false,
      categories: [],
    });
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
    const response = await POST(imageRequest(pngFile()), ctx);
    expect(response.status).toBe(200);
    expect(domainMocks.uploadReviewImage).toHaveBeenCalled();
    expect(nsfwMocks.classifyImageBuffer).toHaveBeenCalled();
  });

  test("returns 400 for invalid business id", async () => {
    const response = await POST(
      imageRequest(pngFile()),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 404 when business missing", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await POST(imageRequest(pngFile()), ctx);
    expect(response.status).toBe(404);
  });

  test("returns 503 when supabase unavailable", async () => {
    domainMocks.getSupabaseAdmin.mockReturnValue(null);
    const response = await POST(imageRequest(pngFile()), ctx);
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
    const response = await POST(imageRequest(pngFile()), ctx);
    expect(response.status).toBe(400);
  });

  test("returns 500 for unexpected upload failures", async () => {
    domainMocks.uploadReviewImage.mockRejectedValue(new Error("storage down"));
    const response = await POST(imageRequest(pngFile()), ctx);
    expect(response.status).toBe(500);
  });

  test("returns 400 when image is too large", async () => {
    domainMocks.uploadReviewImage.mockRejectedValue(new Error("IMAGE_TOO_LARGE"));
    const response = await POST(imageRequest(pngFile()), ctx);
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid multipart body", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/reviews/image", {
        method: "POST",
        headers: { "content-type": "multipart/form-data; boundary=bad" },
        body: "not-multipart",
      }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 when uploaded file exceeds max bytes", async () => {
    const big = new File(
      [new Uint8Array(6 * 1024 * 1024)],
      "review.png",
      { type: "image/png" },
    );
    // Keep magic bytes valid at the start so size check is reached first.
    const response = await POST(imageRequest(big), ctx);
    expect(response.status).toBe(400);
  });
});
