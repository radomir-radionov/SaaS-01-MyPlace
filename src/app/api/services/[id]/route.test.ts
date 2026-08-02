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
  setServiceStatus: vi.fn(),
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
  getServiceById: domainMocks.getServiceById,
  updateService: domainMocks.updateService,
  deleteService: domainMocks.deleteService,
  getBusinessById: domainMocks.getBusinessById,
  setServiceStatus: domainMocks.setServiceStatus,
}));
vi.mock("@/domains/business/server/catalog-item-moderation", () => ({
  moderateAndFinalizeCatalogItem: moderationMocks.moderateAndFinalizeCatalogItem,
  catalogUpdateChangesContent: moderationMocks.catalogUpdateChangesContent,
  catalogUpdateIsRepublishOnly: moderationMocks.catalogUpdateIsRepublishOnly,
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
  status: "active" as const,
  sortOrder: 0,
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
    domainMocks.setServiceStatus.mockResolvedValue({
      ...service,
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
      nextJsonRequest("/api/services/1", "PUT", { name: "Updated" }),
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
      nextJsonRequest("/api/services/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("updates service and queues moderation", async () => {
    const response = await PUT(
      nextJsonRequest("/api/services/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { status: string };
    expect(body.status).toBe("pending");
    expect(domainMocks.setServiceStatus).toHaveBeenCalledWith(1, "pending");
    await vi.waitFor(() => {
      expect(moderationMocks.moderateAndFinalizeCatalogItem).toHaveBeenCalled();
    });
  });

  test("rejects blocked catalog text before update", async () => {
    const response = await PUT(
      nextJsonRequest("/api/services/1", "PUT", { name: "Секс Бля" }),
      ctx,
    );
    const body = await response.json();
    expect(response.status).toBe(400);
    expect(body.code).toBe("CONTENT_BLOCKED");
    expect(domainMocks.updateService).not.toHaveBeenCalled();
  });

  test("hides service without moderation", async () => {
    domainMocks.setServiceStatus.mockResolvedValue({
      ...service,
      status: "hidden",
    });
    const response = await PUT(
      nextJsonRequest("/api/services/1", "PUT", { status: "hidden" }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.setServiceStatus).toHaveBeenCalledWith(1, "hidden");
    expect(moderationMocks.moderateAndFinalizeCatalogItem).not.toHaveBeenCalled();
  });

  test("updates non-content fields without moderation", async () => {
    moderationMocks.catalogUpdateChangesContent.mockReturnValue(false);
    moderationMocks.catalogUpdateIsRepublishOnly.mockReturnValue(false);
    const response = await PUT(
      nextJsonRequest("/api/services/1", "PUT", { sortOrder: 3 }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.setServiceStatus).not.toHaveBeenCalled();
  });

  test("returns 404 when missing", async () => {
    domainMocks.getServiceById.mockResolvedValue(null);
    const response = await PUT(
      nextJsonRequest("/api/services/1", "PUT", { name: "Updated" }),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 400 for invalid payload", async () => {
    const response = await PUT(
      nextJsonRequest("/api/services/1", "PUT", { sortOrder: -1 }),
      ctx,
    );
    expect(response.status).toBe(400);
  });
});

describe("DELETE /api/services/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getServiceById.mockResolvedValue(service);
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    domainMocks.getBusinessById.mockResolvedValue({ id: 1, slug: "demo-salon" });
  });

  test("deletes service", async () => {
    const response = await DELETE(
      new Request("https://myplace.test/api/services/1"),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.deleteService).toHaveBeenCalledWith(1);
  });

  test("returns 404 when missing", async () => {
    domainMocks.getServiceById.mockResolvedValue(null);
    const response = await DELETE(
      new Request("https://myplace.test/api/services/1"),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await DELETE(
      new Request("https://myplace.test/api/services/1"),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("returns 403 when forbidden", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });
    const response = await DELETE(
      new Request("https://myplace.test/api/services/1"),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 400 for invalid service id", async () => {
    const response = await DELETE(
      new Request("https://myplace.test/api/services/bad"),
      mockRouteContext({ id: "bad" }),
    );
    expect(response.status).toBe(400);
  });
});
