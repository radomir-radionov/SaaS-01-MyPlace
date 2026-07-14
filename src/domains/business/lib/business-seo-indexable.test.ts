import { afterEach, describe, expect, test, vi } from "vitest";

import {
  hasIndexableBusinessAddress,
  isBusinessPubliclyIndexable,
  isDemoSeedBusinessSlug,
  shouldIndexDemoSeedContent,
} from "@/domains/business/lib/business-seo-indexable";

describe("hasIndexableBusinessAddress", () => {
  test("accepts street, city, country", () => {
    expect(hasIndexableBusinessAddress("123 Main St, Minsk, Belarus")).toBe(true);
  });

  test("rejects empty and street-only addresses", () => {
    expect(hasIndexableBusinessAddress("")).toBe(false);
    expect(hasIndexableBusinessAddress("123 Main St")).toBe(false);
  });
});

describe("isDemoSeedBusinessSlug", () => {
  test("recognizes seeded demo slugs", () => {
    expect(isDemoSeedBusinessSlug("demo-salon")).toBe(true);
    expect(isDemoSeedBusinessSlug("demo-tattoo")).toBe(true);
    expect(isDemoSeedBusinessSlug("demo-craftsman")).toBe(true);
    expect(isDemoSeedBusinessSlug("test-8mus5")).toBe(false);
  });
});

describe("shouldIndexDemoSeedContent", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("defaults to true outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_INDEX_DEMO_CONTENT", "");
    expect(shouldIndexDemoSeedContent()).toBe(true);
  });

  test("defaults to false in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_INDEX_DEMO_CONTENT", "");
    expect(shouldIndexDemoSeedContent()).toBe(false);
  });

  test("honors explicit env override", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_INDEX_DEMO_CONTENT", "true");
    expect(shouldIndexDemoSeedContent()).toBe(true);
  });
});

describe("isBusinessPubliclyIndexable", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("requires page active and a parseable city", () => {
    expect(
      isBusinessPubliclyIndexable({
        slug: "real-shop",
        address: "1 Example St, Minsk, Belarus",
        pageActive: true,
      }),
    ).toBe(true);

    expect(
      isBusinessPubliclyIndexable({
        slug: "test-8mus5",
        address: "",
        pageActive: true,
      }),
    ).toBe(false);
  });

  test("excludes demo seed slugs in production unless opted in", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_INDEX_DEMO_CONTENT", "");

    expect(
      isBusinessPubliclyIndexable({
        slug: "demo-salon",
        address: "123 Main St, Minsk, Belarus",
        pageActive: true,
      }),
    ).toBe(false);
  });
});
