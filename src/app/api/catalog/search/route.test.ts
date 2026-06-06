import { beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  searchPublicCatalog: vi.fn(),
}));

vi.mock("@/domains/business/server", () => ({
  searchPublicCatalog: mocks.searchPublicCatalog,
}));

import { GET } from "./route";

describe("GET /api/catalog/search", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.searchPublicCatalog.mockResolvedValue({
      businesses: [],
      services: [],
      products: [],
    });
  });

  test("requires q parameter", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/catalog/search"),
    );
    expect(response.status).toBe(400);
  });

  test("returns search results", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/catalog/search?q=coffee"),
    );
    expect(response.status).toBe(200);
    expect(mocks.searchPublicCatalog).toHaveBeenCalled();
  });

  test("passes filters and pagination to the server layer", async () => {
    const response = await GET(
      new NextRequest(
        "http://localhost/api/catalog/search?q=coffee&kind=products&category=food&location=zurich&limit=12&offset=3",
      ),
    );
    expect(response.status).toBe(200);
    expect(mocks.searchPublicCatalog).toHaveBeenCalledWith(
      "coffee",
      expect.objectContaining({
        kind: "products",
        category: ["food"],
        location: ["zurich"],
        limit: 12,
        offset: 3,
      }),
    );
  });

  test("returns 400 for invalid query", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/catalog/search?q=coffee&kind=bad"),
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when search fails", async () => {
    mocks.searchPublicCatalog.mockRejectedValue(new Error("db down"));
    const response = await GET(
      new NextRequest("http://localhost/api/catalog/search?q=coffee"),
    );
    expect(response.status).toBe(500);
  });
});
