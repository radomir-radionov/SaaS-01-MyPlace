import { describe, expect, test } from "vitest";

import {
  catalogReorderBodySchema,
  createReviewBodySchema,
  insertBusinessSchema,
  insertProductSchema,
  insertServiceSchema,
  replyToReviewBodySchema,
  toBusinessPublic,
  type Business,
} from "@/domains/business/schemas";

describe("insertBusinessSchema", () => {
  const valid = {
    slug: "demo-salon",
    name: "Demo Salon",
    email: "cafe@example.com",
    password: "secret",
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

describe("createReviewBodySchema", () => {
  test("accepts valid review", () => {
    expect(
      createReviewBodySchema.safeParse({
        rating: 5,
        comment: "Great experience overall!",
        authorName: "Alex",
      }).success,
    ).toBe(true);
  });

  test("requires paired itemKind and itemId", () => {
    expect(
      createReviewBodySchema.safeParse({
        rating: 4,
        comment: "Good service overall!",
        itemKind: "service",
      }).success,
    ).toBe(false);
    expect(
      createReviewBodySchema.safeParse({
        rating: 4,
        comment: "Good service overall!",
        itemId: 10,
      }).success,
    ).toBe(false);
    expect(
      createReviewBodySchema.safeParse({
        rating: 4,
        comment: "Good service overall!",
        itemKind: "service",
        itemId: 10,
      }).success,
    ).toBe(true);
  });

  test("rejects short comment", () => {
    expect(
      createReviewBodySchema.safeParse({
        rating: 5,
        comment: "short",
      }).success,
    ).toBe(false);
  });

  test("normalizes authorName empty and null values", () => {
    const empty = createReviewBodySchema.parse({
      rating: 5,
      comment: "Great experience overall!",
      authorName: "   ",
    });
    expect(empty.authorName).toBeNull();

    const omitted = createReviewBodySchema.parse({
      rating: 5,
      comment: "Great experience overall!",
    });
    expect(omitted.authorName).toBeNull();
  });
});

describe("replyToReviewBodySchema", () => {
  test("accepts valid reply", () => {
    expect(
      replyToReviewBodySchema.safeParse({
        reply: "Thanks for your feedback!",
      }).success,
    ).toBe(true);
  });

  test("rejects empty reply", () => {
    expect(replyToReviewBodySchema.safeParse({ reply: "" }).success).toBe(
      false,
    );
  });

  test("rejects reply over max length", () => {
    expect(
      replyToReviewBodySchema.safeParse({
        reply: "x".repeat(1001),
      }).success,
    ).toBe(false);
  });
});

describe("toBusinessPublic", () => {
  test("strips password from business row", () => {
    const business: Business = {
      id: 1,
      slug: "demo",
      name: "Demo",
      email: "demo@example.com",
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
    const pub = toBusinessPublic(business);
    expect(pub).not.toHaveProperty("password");
    expect(pub.slug).toBe("demo");
  });
});
