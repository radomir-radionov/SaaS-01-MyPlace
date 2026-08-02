import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

import { nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireBusinessAccess: vi.fn(),
  requireSessionUser: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getProductsByBusinessId: vi.fn(),
  createProduct: vi.fn(),
}));

const moderationMocks = vi.hoisted(() => ({
  moderateAndFinalizeCatalogItem: vi.fn(),
  catalogUpdateIsHideOnly: vi.fn(() => false),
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
  requireSessionUser: accessMocks.requireSessionUser,
}));
vi.mock("@/domains/business/server", () => ({
  getProductsByBusinessId: domainMocks.getProductsByBusinessId,
  createProduct: domainMocks.createProduct,
}));
vi.mock("@/domains/business/server/catalog-item-moderation", () => ({
  moderateAndFinalizeCatalogItem: moderationMocks.moderateAndFinalizeCatalogItem,
  catalogUpdateIsHideOnly: moderationMocks.catalogUpdateIsHideOnly,
}));

import { GET, POST } from "./route";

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
  status: "pending" as const,
  sortOrder: 0,
};

describe("GET /api/products", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    domainMocks.getProductsByBusinessId.mockResolvedValue([
      { ...product, status: "active" },
    ]);
  });

  test("requires businessId", async () => {
    const response = await GET(new NextRequest("http://localhost/api/products"));
    expect(response.status).toBe(400);
  });

  test("returns products", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/products?businessId=1"),
    );
    expect(response.status).toBe(200);
    expect(domainMocks.getProductsByBusinessId).toHaveBeenCalledWith(1, {
      limit: undefined,
      offset: undefined,
      visibility: "public",
    });
  });

  test("returns manage visibility for authorized owners", async () => {
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: true,
      userId: "user-1",
    });
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    const response = await GET(
      new NextRequest("http://localhost/api/products?businessId=1"),
    );
    expect(response.status).toBe(200);
    expect(domainMocks.getProductsByBusinessId).toHaveBeenCalledWith(1, {
      limit: undefined,
      offset: undefined,
      visibility: "manage",
    });
  });

  test("returns 500 when listing fails", async () => {
    domainMocks.getProductsByBusinessId.mockRejectedValue(new Error("db down"));
    const response = await GET(
      new NextRequest("http://localhost/api/products?businessId=1"),
    );
    expect(response.status).toBe(500);
  });
});

describe("POST /api/products", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    moderationMocks.catalogUpdateIsHideOnly.mockReturnValue(false);
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    domainMocks.createProduct.mockResolvedValue(product);
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await POST(
      nextJsonRequest("/api/products", "POST", {
        businessId: 1,
        name: "Shampoo",
        description: "Organic shampoo",
        price: 12.5,
      }),
    );
    expect(response.status).toBe(401);
  });

  test("returns 403 when forbidden", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });
    const response = await POST(
      nextJsonRequest("/api/products", "POST", {
        businessId: 1,
        name: "Shampoo",
        description: "Organic shampoo",
        price: 12.5,
      }),
    );
    expect(response.status).toBe(403);
  });

  test("creates product as pending and schedules moderation", async () => {
    const response = await POST(
      nextJsonRequest("/api/products", "POST", {
        businessId: 1,
        name: "Shampoo",
        description: "Organic shampoo",
        price: 12.5,
      }),
    );
    expect(response.status).toBe(200);
    await vi.waitFor(() => {
      expect(moderationMocks.moderateAndFinalizeCatalogItem).toHaveBeenCalled();
    });
  });

  test("rejects blocked catalog text before create", async () => {
    const response = await POST(
      nextJsonRequest("/api/products", "POST", {
        businessId: 1,
        name: "Секс Бля",
        description: "Organic shampoo",
        price: 1,
      }),
    );
    const body = await response.json();
    expect(response.status).toBe(400);
    expect(body.code).toBe("CONTENT_BLOCKED");
    expect(domainMocks.createProduct).not.toHaveBeenCalled();
  });

  test("returns 500 when create fails", async () => {
    domainMocks.createProduct.mockRejectedValue(new Error("db down"));
    const response = await POST(
      nextJsonRequest("/api/products", "POST", {
        businessId: 1,
        name: "Shampoo",
        description: "Organic shampoo",
        price: 12.5,
      }),
    );
    expect(response.status).toBe(500);
  });

  test("returns 400 for invalid payload", async () => {
    const response = await POST(
      nextJsonRequest("/api/products", "POST", {
        businessId: 1,
        name: "Shampoo",
        description: "Organic shampoo",
        price: 12.5,
        sortOrder: -1,
      }),
    );
    expect(response.status).toBe(400);
  });
});
