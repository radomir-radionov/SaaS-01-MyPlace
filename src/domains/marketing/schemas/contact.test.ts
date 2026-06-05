import { describe, expect, test } from "vitest";

import { supportContactSubmitSchema } from "@/domains/marketing/schemas/contact";

describe("supportContactSubmitSchema", () => {
  test("accepts valid message", () => {
    expect(
      supportContactSubmitSchema.safeParse({
        message: "I need help with my account settings.",
        locale: "en",
      }).success,
    ).toBe(true);
  });

  test("rejects short message", () => {
    expect(
      supportContactSubmitSchema.safeParse({ message: "too short" }).success,
    ).toBe(false);
  });

  test("rejects message over 5000 chars", () => {
    expect(
      supportContactSubmitSchema.safeParse({
        message: "x".repeat(5001),
      }).success,
    ).toBe(false);
  });
});
