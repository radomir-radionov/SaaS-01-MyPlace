import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  listPublicCatalogCategories: vi.fn(),
}));

vi.mock("@/domains/business/server", () => ({
  listPublicCatalogCategories: mocks.listPublicCatalogCategories,
}));

import { GET } from "./route";

describe("GET /api/catalog/facets", () => {
  beforeEach(() => {
    mocks.listPublicCatalogCategories.mockResolvedValue({
      categories: [],
      locations: [],
      popularLocations: [],
      exploreCities: [],
    });
  });

  test("returns facets", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
  });

  test("returns 500 when facet lookup fails", async () => {
    mocks.listPublicCatalogCategories.mockRejectedValue(new Error("db down"));
    const response = await GET();
    expect(response.status).toBe(500);
  });
});
