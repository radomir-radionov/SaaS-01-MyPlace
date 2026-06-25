import { describe, expect, test } from "vitest";

import { meQueryOptions } from "@/domains/auth/queries/me-query-options";

describe("meQueryOptions", () => {
  test("skips remount refetch when hydrated from RSC", () => {
    const options = meQueryOptions(true);
    expect(options.refetchOnMount).toBe(false);
    expect(options).not.toHaveProperty("initialData");
  });

  test("keeps previous data during background refetches", () => {
    const options = meQueryOptions();
    const keepPrevious = options.placeholderData as (
      previousData: unknown,
    ) => unknown;

    expect(keepPrevious({ id: "cached" })).toEqual({ id: "cached" });
    expect(keepPrevious(undefined)).toBeUndefined();
  });

  test("refetches on mount when not hydrated from RSC", () => {
    const options = meQueryOptions(false);
    expect(options.refetchOnMount).toBe(true);
  });
});
