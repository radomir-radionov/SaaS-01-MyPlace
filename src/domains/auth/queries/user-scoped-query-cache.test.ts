import { QueryClient } from "@tanstack/react-query";
import { describe, expect, test } from "vitest";

import {
  clearUserScopedQueryCache,
  invalidatePublicCatalogQueryCache,
} from "@/domains/auth/queries/user-scoped-query-cache";

describe("clearUserScopedQueryCache", () => {
  test("removes cached data that belongs to the previous signed-in user", () => {
    const queryClient = new QueryClient();

    queryClient.setQueryData(["conversations"], [{ id: "thread-1" }]);
    queryClient.setQueryData(["conversation-messages", "thread-1"], {
      messages: [{ id: 1 }],
    });
    queryClient.setQueryData(["open-conversation", 1], { status: "opened" });
    queryClient.setQueryData(["my-businesses"], { businesses: [{ id: 1 }] });
    queryClient.setQueryData(["public-business", 1], { id: 1 });

    clearUserScopedQueryCache(queryClient);

    expect(queryClient.getQueryData(["conversations"])).toBeUndefined();
    expect(
      queryClient.getQueryData(["conversation-messages", "thread-1"]),
    ).toBeUndefined();
    expect(queryClient.getQueryData(["open-conversation", 1])).toBeUndefined();
    expect(queryClient.getQueryData(["my-businesses"])).toBeUndefined();
    expect(queryClient.getQueryData(["public-business", 1])).toEqual({ id: 1 });
  });
});

describe("invalidatePublicCatalogQueryCache", () => {
  test("marks home catalog queries stale after account deletion", () => {
    const queryClient = new QueryClient();

    queryClient.setQueryData(["catalog-pages", "businesses"], {
      businesses: [{ slug: "gone" }],
    });
    queryClient.setQueryData(["catalog-search", "gone"], {
      businesses: [{ slug: "gone" }],
    });
    queryClient.setQueryData(["catalog-facets"], { categories: ["Food"] });
    queryClient.setQueryData(["public-business", 1], { id: 1 });

    invalidatePublicCatalogQueryCache(queryClient);

    expect(
      queryClient.getQueryState(["catalog-pages", "businesses"])?.isInvalidated,
    ).toBe(true);
    expect(
      queryClient.getQueryState(["catalog-search", "gone"])?.isInvalidated,
    ).toBe(true);
    expect(queryClient.getQueryState(["catalog-facets"])?.isInvalidated).toBe(
      true,
    );
    expect(queryClient.getQueryData(["public-business", 1])).toEqual({ id: 1 });
  });
});
