import { describe, expect, test } from "vitest";

import {
  catalogPaginationQuerySchema,
  catalogSearchCategoryParamSchema,
  catalogSearchKindSchema,
  catalogSearchLocationParamSchema,
  catalogSearchQueryParamSchema,
} from "@/domains/business/schemas/catalog-search";

describe("catalogSearchQueryParamSchema", () => {
  test("accepts trimmed query within bounds", () => {
    expect(catalogSearchQueryParamSchema.safeParse("coffee").success).toBe(true);
  });

  test("rejects empty query after trim", () => {
    expect(catalogSearchQueryParamSchema.safeParse("   ").success).toBe(false);
  });

  test("rejects query over max length", () => {
    expect(
      catalogSearchQueryParamSchema.safeParse("x".repeat(121)).success,
    ).toBe(false);
  });
});

describe("catalogSearchKindSchema", () => {
  test("accepts known kinds", () => {
    for (const kind of ["all", "businesses", "services", "products"] as const) {
      expect(catalogSearchKindSchema.safeParse(kind).success).toBe(true);
    }
    expect(catalogSearchKindSchema.safeParse("unknown").success).toBe(false);
  });
});

describe("catalogSearchCategoryParamSchema", () => {
  test("accepts non-empty category up to 80 chars", () => {
    expect(catalogSearchCategoryParamSchema.safeParse("Beauty").success).toBe(
      true,
    );
    expect(catalogSearchCategoryParamSchema.safeParse("").success).toBe(false);
  });
});

describe("catalogSearchLocationParamSchema", () => {
  test("accepts location label", () => {
    expect(
      catalogSearchLocationParamSchema.safeParse("Zurich").success,
    ).toBe(true);
  });
});

describe("catalogPaginationQuerySchema", () => {
  test("coerces limit and offset", () => {
    const parsed = catalogPaginationQuerySchema.safeParse({
      limit: "20",
      offset: "0",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.limit).toBe(20);
      expect(parsed.data.offset).toBe(0);
    }
  });

  test("rejects limit over max page size", () => {
    expect(
      catalogPaginationQuerySchema.safeParse({ limit: "100" }).success,
    ).toBe(false);
  });
});
