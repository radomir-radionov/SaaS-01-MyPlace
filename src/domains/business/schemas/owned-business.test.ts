import { describe, expect, test } from "vitest";

import type { MyBusinessRow } from "@/domains/business/schemas/owned-business";

describe("owned-business types", () => {
  test("MyBusinessRow shape is assignable", () => {
    const row: MyBusinessRow = {
      businessId: 1,
      slug: "demo-salon",
      name: "Demo Salon",
      pageActive: true,
    };
    expect(row.slug).toBe("demo-salon");
  });
});
