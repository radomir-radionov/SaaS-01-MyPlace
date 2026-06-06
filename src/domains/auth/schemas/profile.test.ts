import { describe, expect, test } from "vitest";

import { updateProfileSchema } from "@/domains/auth/schemas/profile";

describe("updateProfileSchema", () => {
  test("accepts name only", () => {
    expect(updateProfileSchema.safeParse({ name: "Alex" }).success).toBe(true);
  });

  test("accepts accountKind only", () => {
    expect(updateProfileSchema.safeParse({ accountKind: "owner" }).success).toBe(
      true,
    );
  });

  test("accepts subscriptionTier only", () => {
    expect(
      updateProfileSchema.safeParse({ subscriptionTier: "pro" }).success,
    ).toBe(true);
  });

  test("rejects empty body", () => {
    expect(updateProfileSchema.safeParse({}).success).toBe(false);
  });

  test("rejects blank name", () => {
    expect(updateProfileSchema.safeParse({ name: "   " }).success).toBe(false);
  });
});
