import { describe, expect, test } from "vitest";

import type { MyBusinessRow } from "@/domains/business/schemas/owned-business";

describe("owned-business types", () => {
  test("MyBusinessRow shape is assignable", () => {
    const row: MyBusinessRow = {
      businessId: 1,
      slug: "demo-cafe",
      name: "Demo Cafe",
      pageActive: true,
    };
    expect(row.slug).toBe("demo-cafe");
  });
});
