import { describe, expect, test } from "vitest";

import {
  collectIndexableExploreCities,
  extractCatalogCity,
  extractCatalogLocation,
  isExploreEligibleCity,
  locationMatchesFilter,
} from "@/domains/business/lib/catalog-location";

describe("extractCatalogCity", () => {
  test("parses street, city, country", () => {
    expect(
      extractCatalogCity("vulica Kastryčnickaja 23, Minsk, Belarus"),
    ).toBe("Minsk");
    expect(extractCatalogCity("123 Main St, Minsk, Belarus")).toBe("Minsk");
  });

  test("parses two-part addresses as city", () => {
    expect(extractCatalogCity("Central district, Minsk")).toBe("Minsk");
  });

  test("returns null for street-only addresses", () => {
    expect(extractCatalogCity("123 Main St")).toBeNull();
    expect(extractCatalogCity("456 Oak Ave")).toBeNull();
  });
});

describe("extractCatalogLocation", () => {
  test("prefers city over country", () => {
    expect(
      extractCatalogLocation("vulica Kastryčnickaja 23, Minsk, Belarus"),
    ).toBe("Minsk");
  });

  test("falls back to legacy single-line address", () => {
    expect(extractCatalogLocation("123 Main St")).toBe("123 Main St");
  });
});

describe("isExploreEligibleCity", () => {
  test("accepts real cities", () => {
    expect(isExploreEligibleCity("Minsk")).toBe(true);
    expect(isExploreEligibleCity("Belarus")).toBe(true);
  });

  test("rejects street-like labels", () => {
    expect(isExploreEligibleCity("123 Main St")).toBe(false);
    expect(isExploreEligibleCity("")).toBe(false);
  });
});

describe("locationMatchesFilter", () => {
  test("matches by parsed city", () => {
    expect(
      locationMatchesFilter("123 Main St, Minsk, Belarus", ["Minsk"]),
    ).toBe(true);
  });

  test("matches by address substring", () => {
    expect(
      locationMatchesFilter("123 Main St, Minsk, Belarus", ["Belarus"]),
    ).toBe(true);
  });
});

describe("collectIndexableExploreCities", () => {
  test("requires minimum business count", () => {
    const addresses = [
      "a, Minsk, BY",
      "b, Minsk, BY",
      "c, Grodno, BY",
    ];
    expect(collectIndexableExploreCities(addresses, 3)).toEqual([]);
    expect(collectIndexableExploreCities([...addresses, "d, Minsk, BY"], 3)).toEqual([
      "Minsk",
    ]);
  });
});
