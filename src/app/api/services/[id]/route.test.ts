import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext, nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireBusinessAccess: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getServiceById: vi.fn(),
  updateService: vi.fn(),
  deleteService: vi.fn(),
  getBusinessById: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireBusinessAccess: accessMocks.requireBusinessAccess,
}));
vi.mock("@/domains/business/server", () => ({
  getServiceById: domainMocks.getServiceById,
  updateService: domainMocks.updateService,
  deleteService: domainMocks.deleteService,
  getBusinessById: domainMocks.getBusinessById,
}));

import { DELETE, GET, PUT } from "./route";

const service = {
  id: 1,
  businessId: 1,
  slug: "haircut",
  name: "Haircut",
  description: "Standard cut",
  price: "25",
  currency: "USD" as const,
  category: null,
  image: null,
  images: [],
  active: true,
  sortOrder: 0,
  averageRating: null,
  reviewCount: 0,
};

const ctx = mockRouteContext({ id: "1" });

describe("GET /api/services/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getServiceById.mockResolvedValue(service);
  });

  test("returns service", async () => {
    const response = await GET(new Request("https://myplace.test/api/services/1"), ctx);
    expect(response.status).toBe(200);
  });

  test("returns 404 when missing", async () => {
    domainMocks.getServiceById.mockResolvedValue(null);
    const response = await GET(new Request("https://myplace.test/api/services/1"), ctx);
    expect(response.status).toBe(404);
  });

  test("returns 400 for invalid service id", async () => {
    const response = await GET(
      new Request("https://myplace.test/api/services/bad"),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when lookup fails", async () => {
    domainMocks.getServiceById.mockRejectedValue(new Error("db down"));
    const response = await GET(new Request("https://myplace.test/api/services/1"), ctx);
    expect(response.status).toBe(500);
  });
});

describe("PUT /api/services/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getServiceById.mockResolvedValue(service);
    domainMocks.updateService.mockResolvedValue(service);
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    domainMocks.getBusinessById.mockResolvedValue({ id: 1, slug: "demo-cafe" });
  });

  test("returns 403 when forbidden", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });
    const response = await PUT(
      nextJsonRequest("/api/services/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("updates service", async () => {
    const response = await PUT(
      nextJsonRequest("/api/services/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(200);
  });

  test("updates service when business slug lookup fails", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await PUT(
      nextJsonRequest("/api/services/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(200);
  });

  test("returns 400 for invalid update payload", async () => {
    const response = await PUT(
      nextJsonRequest("/api/services/1", "PUT", { sortOrder: -1 }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("returns 404 when service missing", async () => {
    domainMocks.getServiceById.mockResolvedValue(null);
    const response = await PUT(
      nextJsonRequest("/api/services/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 500 when update fails", async () => {
    domainMocks.updateService.mockRejectedValue(new Error("db down"));
    const response = await PUT(
      nextJsonRequest("/api/services/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(500);
  });
});

describe("DELETE /api/services/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getServiceById.mockResolvedValue(service);
    domainMocks.deleteService.mockResolvedValue(undefined);
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    domainMocks.getBusinessById.mockResolvedValue({ id: 1, slug: "demo-cafe" });
  });

  test("deletes service", async () => {
    const response = await DELETE(new Request("https://myplace.test/api/services/1"), ctx);
    expect(response.status).toBe(200);
    expect(domainMocks.deleteService).toHaveBeenCalledWith(1);
  });

  test("deletes service when business slug lookup fails", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await DELETE(new Request("https://myplace.test/api/services/1"), ctx);
    expect(response.status).toBe(200);
  });

  test("returns 404 when service missing", async () => {
    domainMocks.getServiceById.mockResolvedValue(null);
    const response = await DELETE(new Request("https://myplace.test/api/services/1"), ctx);
    expect(response.status).toBe(404);
  });

  test("returns 500 when delete fails", async () => {
    domainMocks.deleteService.mockRejectedValue(new Error("db down"));
    const response = await DELETE(new Request("https://myplace.test/api/services/1"), ctx);
    expect(response.status).toBe(500);
  });
});
