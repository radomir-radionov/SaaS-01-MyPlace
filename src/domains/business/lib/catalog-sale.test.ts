import { describe, expect, test } from "vitest";

import {
  isCatalogItemOnSale,
  normalizeCatalogCompareAtPrice,
  parseCatalogPriceAmount,
} from "@/domains/business/lib/catalog-sale";

describe("parseCatalogPriceAmount", () => {
  test("parses numbers and numeric strings", () => {
    expect(parseCatalogPriceAmount(12.5)).toBe(12.5);
    expect(parseCatalogPriceAmount("150")).toBe(150);
    expect(parseCatalogPriceAmount("22,50")).toBe(22.5);
  });

  test("returns null for empty or invalid values", () => {
    expect(parseCatalogPriceAmount(null)).toBeNull();
    expect(parseCatalogPriceAmount("")).toBeNull();
    expect(parseCatalogPriceAmount("abc")).toBeNull();
  });
});

describe("isCatalogItemOnSale", () => {
  test("is true only when compare-at is greater than price", () => {
    expect(isCatalogItemOnSale("120", "150")).toBe(true);
    expect(isCatalogItemOnSale("150", "150")).toBe(false);
    expect(isCatalogItemOnSale("160", "150")).toBe(false);
    expect(isCatalogItemOnSale("120", null)).toBe(false);
  });
});

describe("normalizeCatalogCompareAtPrice", () => {
  test("keeps a valid sale amount and drops invalid ones", () => {
    expect(normalizeCatalogCompareAtPrice("120", "150")).toBe("150");
    expect(normalizeCatalogCompareAtPrice("120", "")).toBeNull();
    expect(normalizeCatalogCompareAtPrice("150", "150")).toBeNull();
    expect(normalizeCatalogCompareAtPrice("120", null)).toBeNull();
  });
});
