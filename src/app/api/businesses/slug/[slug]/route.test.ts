import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext } from "@/test/route-handler-helpers";

const mocks = vi.hoisted(() => ({
  getBusinessBySlug: vi.fn(),
  getSessionUser: vi.fn(),
  isBusinessOwnedByUser: vi.fn(),
  isBusinessPageActive: vi.fn(),
}));

vi.mock("@/domains/business/server", () => ({
  getBusinessBySlug: mocks.getBusinessBySlug,
}));
vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/domains/business/server/ownership", () => ({
  isBusinessOwnedByUser: mocks.isBusinessOwnedByUser,
}));
vi.mock("@/domains/business/server/page-active", () => ({
  isBusinessPageActive: mocks.isBusinessPageActive,
}));

import { GET } from "./route";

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

describe("GET /api/businesses/slug/:slug", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isBusinessPageActive.mockResolvedValue(true);
    mocks.getSessionUser.mockResolvedValue(null);
  });

  test("returns business by slug", async () => {
    mocks.getBusinessBySlug.mockResolvedValue(business);
    const response = await GET(
      new Request("https://myplace.test/api/businesses/slug/demo-salon"),
      mockRouteContext({ slug: "demo-salon" }),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { slug: string };
    expect(body.slug).toBe("demo-salon");
  });

  test("returns 404 when not found", async () => {
    mocks.getBusinessBySlug.mockResolvedValue(null);
    const response = await GET(
      new Request("https://myplace.test/api/businesses/slug/missing"),
      mockRouteContext({ slug: "missing" }),
    );
    expect(response.status).toBe(404);
  });

  test("hides inactive pages from guests", async () => {
    mocks.getBusinessBySlug.mockResolvedValue({ ...business, pageActive: false });
    mocks.isBusinessPageActive.mockResolvedValue(false);
    mocks.getSessionUser.mockResolvedValue(null);

    const response = await GET(
      new Request("https://myplace.test/api/businesses/slug/demo-salon"),
      mockRouteContext({ slug: "demo-salon" }),
    );
    expect(response.status).toBe(404);
  });

  test("allows owners to preview inactive pages", async () => {
    mocks.getBusinessBySlug.mockResolvedValue({ ...business, pageActive: false });
    mocks.isBusinessPageActive.mockResolvedValue(false);
    mocks.getSessionUser.mockResolvedValue({ id: "owner-1" });
    mocks.isBusinessOwnedByUser.mockResolvedValue(true);

    const response = await GET(
      new Request("https://myplace.test/api/businesses/slug/demo-salon"),
      mockRouteContext({ slug: "demo-salon" }),
    );
    expect(response.status).toBe(200);
  });

  test("returns 500 when lookup fails", async () => {
    mocks.getBusinessBySlug.mockRejectedValue(new Error("db down"));
    const response = await GET(
      new Request("https://myplace.test/api/businesses/slug/demo-salon"),
      mockRouteContext({ slug: "demo-salon" }),
    );
    expect(response.status).toBe(500);
  });
});
