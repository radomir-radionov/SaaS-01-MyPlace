import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

import { nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireBusinessAccess: vi.fn(),
  requireSessionUser: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getServicesByBusinessId: vi.fn(),
  createService: vi.fn(),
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
  getServicesByBusinessId: domainMocks.getServicesByBusinessId,
  createService: domainMocks.createService,
}));
vi.mock("@/domains/business/server/catalog-item-moderation", () => ({
  moderateAndFinalizeCatalogItem: moderationMocks.moderateAndFinalizeCatalogItem,
  catalogUpdateIsHideOnly: moderationMocks.catalogUpdateIsHideOnly,
}));

import { GET, POST } from "./route";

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
  status: "pending" as const,
  sortOrder: 0,
};

describe("GET /api/services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    domainMocks.getServicesByBusinessId.mockResolvedValue([
      { ...service, status: "active" },
    ]);
  });

  test("requires businessId", async () => {
    const response = await GET(new NextRequest("http://localhost/api/services"));
    expect(response.status).toBe(400);
  });

  test("returns public services for guests", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/services?businessId=1"),
    );
    expect(response.status).toBe(200);
    expect(domainMocks.getServicesByBusinessId).toHaveBeenCalledWith(1, {
      limit: undefined,
      offset: undefined,
      visibility: "public",
    });
  });

  test("returns manage visibility for catalog owners", async () => {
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
      new NextRequest("http://localhost/api/services?businessId=1"),
    );
    expect(response.status).toBe(200);
    expect(domainMocks.getServicesByBusinessId).toHaveBeenCalledWith(1, {
      limit: undefined,
      offset: undefined,
      visibility: "manage",
    });
  });

  test("returns 500 when listing fails", async () => {
    domainMocks.getServicesByBusinessId.mockRejectedValue(new Error("db down"));
    const response = await GET(
      new NextRequest("http://localhost/api/services?businessId=1"),
    );
    expect(response.status).toBe(500);
  });
});

describe("POST /api/services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    moderationMocks.catalogUpdateIsHideOnly.mockReturnValue(false);
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    domainMocks.createService.mockResolvedValue(service);
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await POST(
      nextJsonRequest("/api/services", "POST", {
        businessId: 1,
        name: "Haircut",
        description: "Standard cut",
        price: "25",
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
      nextJsonRequest("/api/services", "POST", {
        businessId: 1,
        name: "Haircut",
        description: "Standard cut",
        price: "25",
      }),
    );
    expect(response.status).toBe(403);
  });

  test("creates service as pending and schedules moderation", async () => {
    const response = await POST(
      nextJsonRequest("/api/services", "POST", {
        businessId: 1,
        name: "Haircut",
        description: "Standard cut",
        price: "25",
      }),
    );
    expect(response.status).toBe(200);
    expect(domainMocks.createService).toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(moderationMocks.moderateAndFinalizeCatalogItem).toHaveBeenCalled();
    });
  });

  test("rejects blocked catalog text before create", async () => {
    const response = await POST(
      nextJsonRequest("/api/services", "POST", {
        businessId: 1,
        name: "Секс Бля",
        description: "Standard cut",
        price: "1",
      }),
    );
    const body = await response.json();
    expect(response.status).toBe(400);
    expect(body.code).toBe("CONTENT_BLOCKED");
    expect(domainMocks.createService).not.toHaveBeenCalled();
  });

  test("returns 500 when create fails", async () => {
    domainMocks.createService.mockRejectedValue(new Error("db down"));
    const response = await POST(
      nextJsonRequest("/api/services", "POST", {
        businessId: 1,
        name: "Haircut",
        description: "Standard cut",
        price: "25",
      }),
    );
    expect(response.status).toBe(500);
  });

  test("returns 400 for invalid payload", async () => {
    const response = await POST(
      nextJsonRequest("/api/services", "POST", {
        businessId: 1,
        name: "Haircut",
        description: "Standard cut",
        price: "25",
        sortOrder: -1,
      }),
    );
    expect(response.status).toBe(400);
  });
});
