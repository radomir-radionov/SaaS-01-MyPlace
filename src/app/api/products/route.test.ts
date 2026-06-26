import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

import { nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireBusinessAccess: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getProductsByBusinessId: vi.fn(),
  createProduct: vi.fn(),
  getBusinessById: vi.fn(),
}));

const guardMocks = vi.hoisted(() => ({
  requireOwnerWithinProductLimit: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireBusinessAccess: accessMocks.requireBusinessAccess,
}));
vi.mock("@/app/api/_lib/owner-subscription-guards", () => ({
  requireOwnerWithinProductLimit: guardMocks.requireOwnerWithinProductLimit,
}));
vi.mock("@/domains/business/server", () => ({
  getProductsByBusinessId: domainMocks.getProductsByBusinessId,
  createProduct: domainMocks.createProduct,
  getBusinessById: domainMocks.getBusinessById,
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
  active: true,
  sortOrder: 0,
  averageRating: null,
  reviewCount: 0,
};

describe("GET /api/products", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getProductsByBusinessId.mockResolvedValue([product]);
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
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    guardMocks.requireOwnerWithinProductLimit.mockResolvedValue({ ok: true });
    domainMocks.createProduct.mockResolvedValue(product);
    domainMocks.getBusinessById.mockResolvedValue({ id: 1, slug: "demo-cafe" });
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

  test("creates product", async () => {
    const response = await POST(
      nextJsonRequest("/api/products", "POST", {
        businessId: 1,
        name: "Shampoo",
        description: "Organic shampoo",
        price: 12.5,
      }),
    );
    expect(response.status).toBe(200);
  });

  test("creates product when business slug lookup fails", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await POST(
      nextJsonRequest("/api/products", "POST", {
        businessId: 1,
        name: "Shampoo",
        description: "Organic shampoo",
        price: 12.5,
      }),
    );
    expect(response.status).toBe(200);
  });

  test("returns 403 when product limit is reached", async () => {
    guardMocks.requireOwnerWithinProductLimit.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Product limit reached" }, { status: 403 }),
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
