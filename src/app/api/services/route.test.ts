import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

import { nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireBusinessAccess: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  getServicesByBusinessId: vi.fn(),
  createService: vi.fn(),
  getBusinessById: vi.fn(),
}));

const guardMocks = vi.hoisted(() => ({
  requireOwnerWithinServiceLimit: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireBusinessAccess: accessMocks.requireBusinessAccess,
}));
vi.mock("@/app/api/_lib/owner-subscription-guards", () => ({
  requireOwnerWithinServiceLimit: guardMocks.requireOwnerWithinServiceLimit,
}));
vi.mock("@/domains/business/server", () => ({
  getServicesByBusinessId: domainMocks.getServicesByBusinessId,
  createService: domainMocks.createService,
  getBusinessById: domainMocks.getBusinessById,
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
  active: true,
  sortOrder: 0,
  averageRating: null,
  reviewCount: 0,
};

describe("GET /api/services", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    domainMocks.getServicesByBusinessId.mockResolvedValue([service]);
  });

  test("requires businessId", async () => {
    const response = await GET(new NextRequest("http://localhost/api/services"));
    expect(response.status).toBe(400);
  });

  test("returns services", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/services?businessId=1"),
    );
    expect(response.status).toBe(200);
    expect(domainMocks.getServicesByBusinessId).toHaveBeenCalledWith(1, {
      limit: undefined,
      offset: undefined,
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
    accessMocks.requireBusinessAccess.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    guardMocks.requireOwnerWithinServiceLimit.mockResolvedValue({ ok: true });
    domainMocks.createService.mockResolvedValue(service);
    domainMocks.getBusinessById.mockResolvedValue({ id: 1, slug: "demo-cafe" });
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

  test("creates service", async () => {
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
  });

  test("creates service when business slug lookup fails", async () => {
    domainMocks.getBusinessById.mockResolvedValue(null);
    const response = await POST(
      nextJsonRequest("/api/services", "POST", {
        businessId: 1,
        name: "Haircut",
        description: "Standard cut",
        price: "25",
      }),
    );
    expect(response.status).toBe(200);
  });

  test("returns 403 when service limit is reached", async () => {
    guardMocks.requireOwnerWithinServiceLimit.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Service limit reached" }, { status: 403 }),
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
