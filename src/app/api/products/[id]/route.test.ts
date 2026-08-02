import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext, nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireBusinessAccess: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getProductById: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
  getBusinessById: vi.fn(),
  setProductStatus: vi.fn(),
}));

const moderationMocks = vi.hoisted(() => ({
  moderateAndFinalizeCatalogItem: vi.fn(),
  catalogUpdateChangesContent: vi.fn(() => true),
  catalogUpdateIsRepublishOnly: vi.fn(() => false),
}));

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    after: (fn: () => void | Promise<void>) => {
      void Promise.resolve().then(fn);
    },
  };
});

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireBusinessAccess: accessMocks.requireBusinessAccess,
}));
vi.mock("@/domains/business/server", () => ({
  getProductById: domainMocks.getProductById,
  updateProduct: domainMocks.updateProduct,
  deleteProduct: domainMocks.deleteProduct,
  getBusinessById: domainMocks.getBusinessById,
  setProductStatus: domainMocks.setProductStatus,
}));
vi.mock("@/domains/business/server/catalog-item-moderation", () => ({
  moderateAndFinalizeCatalogItem: moderationMocks.moderateAndFinalizeCatalogItem,
  catalogUpdateChangesContent: moderationMocks.catalogUpdateChangesContent,
  catalogUpdateIsRepublishOnly: moderationMocks.catalogUpdateIsRepublishOnly,
}));

import { DELETE, GET, PUT } from "./route";

const product = {
  id: 1,
  businessId: 1,
  slug: "shampoo",
  name: "Shampoo",
  description: "Organic shampoo",
  price: "12.5",
  currency: "USD" as const,
  category: null,
  image: null,
  images: [],
  status: "active" as const,
  sortOrder: 0,
};

const ctx = mockRouteContext({ id: "1" });

describe("GET /api/products/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getProductById.mockResolvedValue(product);
  });

  test("returns product", async () => {
    const response = await GET(new Request("https://myplace.test/api/products/1"), ctx);
    expect(response.status).toBe(200);
  });

  test("returns 404 when missing", async () => {
    domainMocks.getProductById.mockResolvedValue(null);
    const response = await GET(new Request("https://myplace.test/api/products/1"), ctx);
    expect(response.status).toBe(404);
  });

  test("returns 400 for invalid product id", async () => {
    const response = await GET(
      new Request("https://myplace.test/api/products/bad"),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when lookup fails", async () => {
    domainMocks.getProductById.mockRejectedValue(new Error("db down"));
    const response = await GET(new Request("https://myplace.test/api/products/1"), ctx);
    expect(response.status).toBe(500);
  });
});

describe("PUT /api/products/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getProductById.mockResolvedValue(product);
    domainMocks.updateProduct.mockResolvedValue(product);
    domainMocks.setProductStatus.mockResolvedValue({
      ...product,
      status: "pending",
    });
    moderationMocks.catalogUpdateChangesContent.mockReturnValue(true);
    moderationMocks.catalogUpdateIsRepublishOnly.mockReturnValue(false);
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    domainMocks.getBusinessById.mockResolvedValue({ id: 1, slug: "demo-salon" });
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await PUT(
      nextJsonRequest("/api/products/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("returns 403 when forbidden", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });
    const response = await PUT(
      nextJsonRequest("/api/products/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("updates product and queues moderation", async () => {
    const response = await PUT(
      nextJsonRequest("/api/products/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { status: string };
    expect(body.status).toBe("pending");
  });

  test("rejects blocked catalog text before update", async () => {
    const response = await PUT(
      nextJsonRequest("/api/products/1", "PUT", { name: "Секс Бля" }),
      ctx,
    );
    const body = await response.json();
    expect(response.status).toBe(400);
    expect(body.code).toBe("CONTENT_BLOCKED");
    expect(domainMocks.updateProduct).not.toHaveBeenCalled();
  });

  test("returns 400 for invalid update payload", async () => {
    const response = await PUT(
      nextJsonRequest("/api/products/1", "PUT", { sortOrder: -1 }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("returns 404 when product missing", async () => {
    domainMocks.getProductById.mockResolvedValue(null);
    const response = await PUT(
      nextJsonRequest("/api/products/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 500 when update fails", async () => {
    domainMocks.updateProduct.mockRejectedValue(new Error("db down"));
    const response = await PUT(
      nextJsonRequest("/api/products/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(500);
  });

  test("hides product without moderation queue", async () => {
    domainMocks.setProductStatus.mockResolvedValue({
      ...product,
      status: "hidden",
    });
    const response = await PUT(
      nextJsonRequest("/api/products/1", "PUT", { status: "hidden" }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.setProductStatus).toHaveBeenCalledWith(1, "hidden");
    expect(moderationMocks.moderateAndFinalizeCatalogItem).not.toHaveBeenCalled();
  });

  test("updates non-content fields without moderation", async () => {
    moderationMocks.catalogUpdateChangesContent.mockReturnValue(false);
    moderationMocks.catalogUpdateIsRepublishOnly.mockReturnValue(false);
    const response = await PUT(
      nextJsonRequest("/api/products/1", "PUT", { sortOrder: 3 }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.setProductStatus).not.toHaveBeenCalled();
  });

  test("revalidates by business id when business lookup fails", async () => {
    moderationMocks.catalogUpdateChangesContent.mockReturnValue(false);
    moderationMocks.catalogUpdateIsRepublishOnly.mockReturnValue(false);
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await PUT(
      nextJsonRequest("/api/products/1", "PUT", { sortOrder: 2 }),
      ctx,
    );
    expect(response.status).toBe(200);
  });

  test("returns 400 for invalid product id on update", async () => {
    const response = await PUT(
      nextJsonRequest("/api/products/bad", "PUT", { name: "Updated" }),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });
});

describe("DELETE /api/products/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getProductById.mockResolvedValue(product);
    domainMocks.deleteProduct.mockResolvedValue(undefined);
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    domainMocks.getBusinessById.mockResolvedValue({ id: 1, slug: "demo-salon" });
  });

  test("deletes product", async () => {
    const response = await DELETE(new Request("https://myplace.test/api/products/1"), ctx);
    expect(response.status).toBe(200);
  });

  test("returns 404 when product missing", async () => {
    domainMocks.getProductById.mockResolvedValue(null);
    const response = await DELETE(new Request("https://myplace.test/api/products/1"), ctx);
    expect(response.status).toBe(404);
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await DELETE(new Request("https://myplace.test/api/products/1"), ctx);
    expect(response.status).toBe(401);
  });

  test("returns 403 when forbidden", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });
    const response = await DELETE(new Request("https://myplace.test/api/products/1"), ctx);
    expect(response.status).toBe(403);
  });

  test("returns 400 for invalid product id", async () => {
    const response = await DELETE(
      new Request("https://myplace.test/api/products/bad"),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when delete fails", async () => {
    domainMocks.deleteProduct.mockRejectedValue(new Error("db down"));
    const response = await DELETE(new Request("https://myplace.test/api/products/1"), ctx);
    expect(response.status).toBe(500);
  });
});
