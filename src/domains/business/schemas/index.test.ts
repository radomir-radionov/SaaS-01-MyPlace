import { describe, expect, test } from "vitest";

import {
  catalogReorderBodySchema,
  insertBusinessSchema,
  insertProductSchema,
  insertServiceSchema,
  toBusinessPublic,
  type Business,
} from "@/domains/business/schemas";

describe("insertBusinessSchema", () => {
  const valid = {
    slug: "demo-salon",
    name: "Demo Salon",
    email: "cafe@example.com",
    description: "A cozy cafe",
    category: "Food",
    address: "1 Main St",
    phone: "+1234567890",
  };

  test("accepts valid business", () => {
    expect(insertBusinessSchema.safeParse(valid).success).toBe(true);
  });

  test("rejects invalid email", () => {
    expect(
      insertBusinessSchema.safeParse({ ...valid, email: "bad" }).success,
    ).toBe(false);
  });

  test("rejects description over max length", () => {
    expect(
      insertBusinessSchema.safeParse({
        ...valid,
        description: "x".repeat(401),
      }).success,
    ).toBe(false);
  });
});

describe("insertServiceSchema", () => {
  test("accepts valid service", () => {
    expect(
      insertServiceSchema.safeParse({
        businessId: 1,
        name: "Haircut",
        description: "Standard cut",
        price: "25",
        compareAtPrice: "30",
      }).success,
    ).toBe(true);
  });

  test("rejects too many images", () => {
    expect(
      insertServiceSchema.safeParse({
        businessId: 1,
        name: "Haircut",
        description: "Standard cut",
        price: 25,
        images: ["a", "b", "c", "d", "e", "f", "g"],
      }).success,
    ).toBe(false);
  });
});

describe("insertProductSchema", () => {
  test("accepts numeric price", () => {
    expect(
      insertProductSchema.safeParse({
        businessId: 1,
        name: "Shampoo",
        description: "Organic shampoo",
        price: 12.5,
        compareAtPrice: 18,
      }).success,
    ).toBe(true);
  });

  test("accepts null compareAtPrice", () => {
    expect(
      insertProductSchema.safeParse({
        businessId: 1,
        name: "Shampoo",
        description: "Organic shampoo",
        price: 12.5,
        compareAtPrice: null,
      }).success,
    ).toBe(true);
  });
});

describe("catalogReorderBodySchema", () => {
  test("requires ordered ids", () => {
    expect(
      catalogReorderBodySchema.safeParse({
        kind: "service",
        category: null,
        orderedIds: [3, 1, 2],
      }).success,
    ).toBe(true);
    expect(
      catalogReorderBodySchema.safeParse({
        kind: "product",
        category: "Retail",
        orderedIds: [],
      }).success,
    ).toBe(false);
  });
});



describe("toBusinessPublic", () => {
  test("returns the public business row", () => {
    const business: Business = {
      id: 1,
      slug: "demo",
      name: "Demo",
      email: "demo@example.com",
      description: "Desc",
      category: "Food",
      address: "Addr",
      mapLatitude: null,
      mapLongitude: null,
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
    const pub = toBusinessPublic(business);
    expect(pub.slug).toBe("demo");
  });
});
