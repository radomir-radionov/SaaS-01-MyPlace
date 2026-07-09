import { beforeEach, describe, expect, test, vi } from "vitest";

import { nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireSessionUser: vi.fn(),
  requireOwnerRole: vi.fn(),
}));

const limitMocks = vi.hoisted(() => ({
  requireOwnerWithinPageLimit: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  createBusiness: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireSessionUser: accessMocks.requireSessionUser,
  requireOwnerRole: accessMocks.requireOwnerRole,
}));
vi.mock("@/app/api/_lib/owner-page-limit", () => ({
  requireOwnerWithinPageLimit: limitMocks.requireOwnerWithinPageLimit,
}));
vi.mock("@/domains/business/server", () => ({
  createBusiness: domainMocks.createBusiness,
}));

import { POST } from "./route";

const business = {
  id: 1,
  slug: "new-cafe",
  name: "New Cafe",
  email: "cafe@example.com",
  password: "secret",
  description: "A cozy cafe",
  category: "Food",
  address: "1 Main St",
  phone: "+1234567890",
  businessHours: null,
  logo: null,
  banner: null,
  instagram: null,
  telegram: null,
  socialLinks: null,
  catalogCategories: null,
  pageActive: true,
};

const validBody = {
  slug: "new-cafe",
  name: "New Cafe",
  email: "cafe@example.com",
  password: "secret",
  description: "A cozy cafe",
  category: "Food",
  address: "1 Main St",
  phone: "+1234567890",
};

describe("POST /api/businesses", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: true,
      userId: "user-1",
    });
    accessMocks.requireOwnerRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "owner",
    });
    limitMocks.requireOwnerWithinPageLimit.mockResolvedValue({ ok: true });
    domainMocks.createBusiness.mockResolvedValue(business);
  });

  test("returns 401 without session", async () => {
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await POST(
      nextJsonRequest("/api/businesses", "POST", validBody),
    );
    expect(response.status).toBe(401);
  });

  test("returns 403 when owner role check passes but role is not owner", async () => {
    accessMocks.requireOwnerRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "admin",
    });
    const response = await POST(
      nextJsonRequest("/api/businesses", "POST", validBody),
    );
    expect(response.status).toBe(403);
  });

  test("returns 403 for non-owner", async () => {
    accessMocks.requireOwnerRole.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });
    const response = await POST(
      nextJsonRequest("/api/businesses", "POST", validBody),
    );
    expect(response.status).toBe(403);
  });

  test("returns 403 when page limit reached", async () => {
    limitMocks.requireOwnerWithinPageLimit.mockResolvedValue({
      ok: false,
      response: Response.json(
        {
          error: "Business page limit reached",
          code: "OWNER_LIMIT_BUSINESSES",
          limit: 2,
          current: 2,
        },
        { status: 403 },
      ),
    });
    const response = await POST(
      nextJsonRequest("/api/businesses", "POST", validBody),
    );
    expect(response.status).toBe(403);
    expect(domainMocks.createBusiness).not.toHaveBeenCalled();
  });

  test("creates business", async () => {
    const response = await POST(
      nextJsonRequest("/api/businesses", "POST", validBody),
    );
    expect(response.status).toBe(200);
    expect(domainMocks.createBusiness).toHaveBeenCalled();
  });

  test("creates business with social links", async () => {
    const response = await POST(
      nextJsonRequest("/api/businesses", "POST", {
        ...validBody,
        socialLinks: [{ name: "Instagram", url: "https://instagram.com/demo" }],
      }),
    );
    expect(response.status).toBe(200);
    expect(domainMocks.createBusiness).toHaveBeenCalled();
  });

  test("returns 400 for invalid payload", async () => {
    const response = await POST(
      nextJsonRequest("/api/businesses", "POST", { ...validBody, email: "bad" }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when create fails", async () => {
    domainMocks.createBusiness.mockRejectedValue(new Error("db down"));
    const response = await POST(
      nextJsonRequest("/api/businesses", "POST", validBody),
    );
    expect(response.status).toBe(500);
  });
});
