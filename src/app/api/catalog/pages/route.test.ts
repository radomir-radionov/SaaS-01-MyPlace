import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  listPublicCatalogPages: vi.fn(),
}));

vi.mock("@/domains/business/server", () => ({
  listPublicCatalogPages: mocks.listPublicCatalogPages,
}));

import { GET } from "./route";

describe("GET /api/catalog/pages", () => {
  beforeEach(() => {
    mocks.listPublicCatalogPages.mockResolvedValue({
      businesses: [],
      services: [],
      products: [],
    });
  });

  test("returns catalog pages", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/catalog/pages"),
    );
    expect(response.status).toBe(200);
  });

  test("passes filters and pagination to the server layer", async () => {
    const response = await GET(
      new NextRequest(
        "http://localhost/api/catalog/pages?kind=services&category=cafe&location=berlin&limit=10&offset=5",
      ),
    );
    expect(response.status).toBe(200);
    expect(mocks.listPublicCatalogPages).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "services",
        category: ["cafe"],
        location: ["berlin"],
        limit: 10,
        offset: 5,
      }),
    );
  });

  test("returns 400 for invalid query", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/catalog/pages?kind=invalid-kind"),
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when listing fails", async () => {
    mocks.listPublicCatalogPages.mockRejectedValue(new Error("db down"));
    const response = await GET(
      new NextRequest("http://localhost/api/catalog/pages"),
    );
    expect(response.status).toBe(500);
  });
});
