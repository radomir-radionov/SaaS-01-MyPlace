import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

import { mockRouteContext, nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireBusinessAccess: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getBusinessById: vi.fn(),
  updateBusiness: vi.fn(),
  deleteBusiness: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireBusinessAccess: accessMocks.requireBusinessAccess,
}));
vi.mock("@/domains/business/server", () => ({
  getBusinessById: domainMocks.getBusinessById,
  updateBusiness: domainMocks.updateBusiness,
  deleteBusiness: domainMocks.deleteBusiness,
}));

import { DELETE, GET, PUT } from "./route";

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

const ctx = mockRouteContext({ id: "1" });

describe("GET /api/businesses/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getBusinessById.mockResolvedValue(business);
  });

  test("returns business", async () => {
    const response = await GET(new Request("https://myplace.test/api/businesses/1"), ctx);
    expect(response.status).toBe(200);
  });

  test("returns 400 for invalid id", async () => {
    const response = await GET(
      new Request("https://myplace.test/api/businesses/bad"),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 404 when business missing", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await GET(new Request("https://myplace.test/api/businesses/1"), ctx);
    expect(response.status).toBe(404);
  });

  test("returns 500 when lookup fails", async () => {
    domainMocks.getBusinessById.mockRejectedValue(new Error("db down"));
    const response = await GET(new Request("https://myplace.test/api/businesses/1"), ctx);
    expect(response.status).toBe(500);
  });
});

describe("PUT /api/businesses/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    domainMocks.getBusinessById.mockResolvedValue(business);
    domainMocks.updateBusiness.mockResolvedValue(business);
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await PUT(
      nextJsonRequest("/api/businesses/1", "PUT", { name: "Updated" }),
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
      nextJsonRequest("/api/businesses/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 400 for invalid id", async () => {
    const response = await PUT(
      nextJsonRequest("/api/businesses/bad", "PUT", { name: "Updated" }),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("updates business", async () => {
    const response = await PUT(
      nextJsonRequest("/api/businesses/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.updateBusiness).toHaveBeenCalled();
  });

  test("updates business with social links", async () => {
    const response = await PUT(
      nextJsonRequest("/api/businesses/1", "PUT", {
        socialLinks: [{ name: "Telegram", url: "https://t.me/demo" }],
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.updateBusiness).toHaveBeenCalled();
  });

  test("returns 400 for invalid payload", async () => {
    const response = await PUT(
      nextJsonRequest("/api/businesses/1", "PUT", { email: "not-an-email" }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when update fails", async () => {
    domainMocks.updateBusiness.mockRejectedValue(new Error("db down"));
    const response = await PUT(
      nextJsonRequest("/api/businesses/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(500);
  });

  test("updates catalog categories without limits", async () => {
    domainMocks.getBusinessById.mockResolvedValue({
      ...business,
      catalogCategories: { services: ["A"], products: [] },
    });

    const response = await PUT(
      nextJsonRequest("/api/businesses/1", "PUT", {
        catalogCategories: { services: ["A", "B"], products: [] },
      }),
      ctx,
    );
    expect(response.status).toBe(200);
  });
});

describe("DELETE /api/businesses/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getBusinessById.mockResolvedValue(business);
    domainMocks.deleteBusiness.mockResolvedValue(undefined);
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
  });

  test("deletes business", async () => {
    const response = await DELETE(new Request("https://myplace.test/api/businesses/1"), ctx);
    expect(response.status).toBe(200);
    expect(domainMocks.deleteBusiness).toHaveBeenCalledWith(1);
  });

  test("returns 404 when missing", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await DELETE(new Request("https://myplace.test/api/businesses/1"), ctx);
    expect(response.status).toBe(404);
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await DELETE(new Request("https://myplace.test/api/businesses/1"), ctx);
    expect(response.status).toBe(401);
  });

  test("returns 403 when forbidden", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });
    const response = await DELETE(new Request("https://myplace.test/api/businesses/1"), ctx);
    expect(response.status).toBe(403);
  });

  test("returns 500 when delete fails", async () => {
    domainMocks.deleteBusiness.mockRejectedValue(new Error("db down"));
    const response = await DELETE(new Request("https://myplace.test/api/businesses/1"), ctx);
    expect(response.status).toBe(500);
  });

  test("returns 400 for invalid id", async () => {
    const response = await DELETE(
      new Request("https://myplace.test/api/businesses/bad"),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });
});
