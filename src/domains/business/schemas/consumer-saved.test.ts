import { describe, expect, test } from "vitest";

import {
  consumerFavoriteKeysBodySchema,
  consumerFollowSlugsBodySchema,
  consumerRequestKeysBodySchema,
} from "./consumer-saved";

describe("consumer-saved schemas", () => {
  test("accepts valid favorite keys", () => {
    expect(
      consumerFavoriteKeysBodySchema.safeParse({
        keys: ["service:1:2", "product:3:4"],
      }).success,
    ).toBe(true);
  });

  test("rejects invalid favorite keys", () => {
    expect(
      consumerFavoriteKeysBodySchema.safeParse({
        keys: ["not-a-key"],
      }).success,
    ).toBe(false);
  });

  test("accepts request keys with optional active item", () => {
    expect(
      consumerRequestKeysBodySchema.safeParse({
        keys: ["service:1:2"],
        activeItemKey: "service:1:2",
      }).success,
    ).toBe(true);
    expect(
      consumerRequestKeysBodySchema.safeParse({
        keys: ["service:1:2"],
        activeItemKey: null,
      }).success,
    ).toBe(true);
  });

  test("rejects invalid active request key", () => {
    expect(
      consumerRequestKeysBodySchema.safeParse({
        keys: ["service:1:2"],
        activeItemKey: "bad",
      }).success,
    ).toBe(false);
  });

  test("accepts follow slugs", () => {
    expect(
      consumerFollowSlugsBodySchema.safeParse({
        slugs: ["demo-salon", "bakery"],
      }).success,
    ).toBe(true);
  });

  test("rejects empty follow slugs", () => {
    expect(
      consumerFollowSlugsBodySchema.safeParse({
        slugs: ["  "],
      }).success,
    ).toBe(false);
  });
});
