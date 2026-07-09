import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireBusinessAccess: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  uploadBusinessPortfolioImage: vi.fn(),
  getSupabaseAdmin: vi.fn(),
}));

const nsfwMocks = vi.hoisted(() => ({
  classifyImageBuffer: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireBusinessAccess: accessMocks.requireBusinessAccess,
}));
vi.mock("@/domains/business/server/portfolio-image-upload", () => ({
  uploadBusinessPortfolioImage: domainMocks.uploadBusinessPortfolioImage,
}));
vi.mock("@/shared/lib/supabase/supabase-server", () => ({
  getSupabaseAdmin: domainMocks.getSupabaseAdmin,
}));
vi.mock("@/shared/lib/moderation/nsfw-image", () => ({
  classifyImageBuffer: nsfwMocks.classifyImageBuffer,
}));

import { POST } from "./route";

const ctx = mockRouteContext({ id: "1" });

function imageRequest(file?: File) {
  const form = new FormData();
  if (file) form.set("file", file);
  return new Request("https://myplace.test/api/businesses/1/portfolio-image", {
    method: "POST",
    body: form,
  });
}

describe("POST /api/businesses/:id/portfolio-image", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    domainMocks.getSupabaseAdmin.mockReturnValue({});
    domainMocks.uploadBusinessPortfolioImage.mockResolvedValue(
      "https://cdn.test/portfolio.png",
    );
    nsfwMocks.classifyImageBuffer.mockResolvedValue({
      flagged: false,
      categories: [],
    });
  });

  test("returns 403 when forbidden", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });
    const response = await POST(imageRequest(), ctx);
    expect(response.status).toBe(403);
  });

  test("rejects missing file", async () => {
    const response = await POST(imageRequest(), ctx);
    expect(response.status).toBe(400);
  });

  test("uploads image", async () => {
    const file = new File([new Uint8Array([1, 2, 3])], "photo.png", {
      type: "image/png",
    });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(200);
    expect(domainMocks.uploadBusinessPortfolioImage).toHaveBeenCalled();
    expect(nsfwMocks.classifyImageBuffer).toHaveBeenCalled();
  });

  test("blocks high-scoring 18+ images before upload", async () => {
    nsfwMocks.classifyImageBuffer.mockResolvedValue({
      flagged: true,
      categories: ["nsfw/porn"],
    });
    const file = new File([new Uint8Array([1, 2, 3])], "photo.png", {
      type: "image/png",
    });

    const response = await POST(imageRequest(file), ctx);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.code).toBe("CONTENT_BLOCKED");
    expect(domainMocks.uploadBusinessPortfolioImage).not.toHaveBeenCalled();
  });

  test("does not upload when image moderation provider fails", async () => {
    nsfwMocks.classifyImageBuffer.mockRejectedValue(new Error("model down"));
    const file = new File([new Uint8Array([1, 2, 3])], "photo.png", {
      type: "image/png",
    });

    const response = await POST(imageRequest(file), ctx);
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.code).toBe("CONTENT_MODERATION_UNAVAILABLE");
    expect(domainMocks.uploadBusinessPortfolioImage).not.toHaveBeenCalled();
  });

  test("returns 400 for invalid business id", async () => {
    const response = await POST(
      imageRequest(
        new File([new Uint8Array([1])], "photo.png", { type: "image/png" }),
      ),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 503 in demo mode without supabase", async () => {
    domainMocks.getSupabaseAdmin.mockReturnValue(null);
    const file = new File([new Uint8Array([1, 2, 3])], "photo.png", {
      type: "image/png",
    });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(503);
  });

  test("rejects unsupported mime type", async () => {
    const file = new File([new Uint8Array([1, 2, 3])], "doc.pdf", {
      type: "application/pdf",
    });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid multipart body", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/businesses/1/portfolio-image", {
        method: "POST",
        headers: { "content-type": "multipart/form-data; boundary=bad" },
        body: "not-multipart",
      }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("maps invalid image type errors", async () => {
    domainMocks.uploadBusinessPortfolioImage.mockRejectedValue(
      new Error("INVALID_IMAGE_TYPE"),
    );
    const file = new File([new Uint8Array([1, 2, 3])], "photo.png", {
      type: "image/png",
    });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(400);
  });

  test("returns 500 for unexpected upload failures", async () => {
    domainMocks.uploadBusinessPortfolioImage.mockRejectedValue(
      new Error("storage down"),
    );
    const file = new File([new Uint8Array([1, 2, 3])], "photo.png", {
      type: "image/png",
    });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(500);
  });

  test("maps upload size errors", async () => {
    domainMocks.uploadBusinessPortfolioImage.mockRejectedValue(
      new Error("IMAGE_TOO_LARGE"),
    );
    const file = new File([new Uint8Array([1, 2, 3])], "photo.png", {
      type: "image/png",
    });
    const response = await POST(imageRequest(file), ctx);
    expect(response.status).toBe(400);
  });
});
