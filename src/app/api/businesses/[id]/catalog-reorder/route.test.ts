import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext, nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireBusinessAccess: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  reorderCatalogItems: vi.fn(),
  getBusinessById: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireBusinessAccess: accessMocks.requireBusinessAccess,
}));
vi.mock("@/domains/business/server", () => ({
  reorderCatalogItems: domainMocks.reorderCatalogItems,
  getBusinessById: domainMocks.getBusinessById,
  CatalogReorderError: class CatalogReorderError extends Error {
    constructor(
      message: string,
      readonly status = 400,
    ) {
      super(message);
      this.name = "CatalogReorderError";
    }
  },
}));

import { PUT } from "./route";

const ctx = mockRouteContext({ id: "1" });

describe("PUT /api/businesses/:id/catalog-reorder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    domainMocks.reorderCatalogItems.mockResolvedValue(undefined);
    domainMocks.getBusinessById.mockResolvedValue({ id: 1, slug: "demo-salon" });
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await PUT(
      nextJsonRequest("/api/businesses/1/catalog-reorder", "PUT", {
        kind: "service",
        category: null,
        orderedIds: [1, 2],
      }),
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
      nextJsonRequest("/api/businesses/1/catalog-reorder", "PUT", {
        kind: "service",
        category: null,
        orderedIds: [1, 2],
      }),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("reorders catalog", async () => {
    const response = await PUT(
      nextJsonRequest("/api/businesses/1/catalog-reorder", "PUT", {
        kind: "service",
        category: null,
        orderedIds: [1, 2],
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.reorderCatalogItems).toHaveBeenCalled();
  });

  test("returns 400 for invalid business id", async () => {
    const response = await PUT(
      nextJsonRequest("/api/businesses/bad/catalog-reorder", "PUT", {
        kind: "service",
        category: null,
        orderedIds: [1, 2],
      }),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid payload", async () => {
    const response = await PUT(
      nextJsonRequest("/api/businesses/1/catalog-reorder", "PUT", {
        kind: "invalid",
        orderedIds: [],
      }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("returns catalog reorder domain errors", async () => {
    const { CatalogReorderError } = await import("@/domains/business/server");
    domainMocks.reorderCatalogItems.mockRejectedValue(
      new CatalogReorderError("Category mismatch"),
    );
    const response = await PUT(
      nextJsonRequest("/api/businesses/1/catalog-reorder", "PUT", {
        kind: "service",
        category: "Drinks",
        orderedIds: [1, 2],
      }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("returns catalog reorder not found errors", async () => {
    const { CatalogReorderError } = await import("@/domains/business/server");
    domainMocks.reorderCatalogItems.mockRejectedValue(
      new CatalogReorderError("Business not found", 404),
    );
    const response = await PUT(
      nextJsonRequest("/api/businesses/1/catalog-reorder", "PUT", {
        kind: "service",
        category: "Drinks",
        orderedIds: [1, 2],
      }),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 500 on unexpected failure", async () => {
    domainMocks.reorderCatalogItems.mockRejectedValue(new Error("db down"));
    const response = await PUT(
      nextJsonRequest("/api/businesses/1/catalog-reorder", "PUT", {
        kind: "service",
        category: null,
        orderedIds: [1, 2],
      }),
      ctx,
    );
    expect(response.status).toBe(500);
  });
});
