import { describe, expect, test, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  assertTextAllowed: vi.fn(),
  setServiceStatus: vi.fn(),
  setProductStatus: vi.fn(),
  getBusinessById: vi.fn(),
  revalidateBusinessCatalogItemPage: vi.fn(),
  revalidateBusinessPublicPagesById: vi.fn(),
}));

vi.mock("@/shared/lib/moderation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/lib/moderation")>();
  return {
    ...actual,
    assertTextAllowed: mocks.assertTextAllowed,
  };
});

vi.mock("@/domains/business/server", () => ({
  setServiceStatus: mocks.setServiceStatus,
  setProductStatus: mocks.setProductStatus,
  getBusinessById: mocks.getBusinessById,
}));

vi.mock("@/shared/lib/revalidation/public-catalog", () => ({
  revalidateBusinessCatalogItemPage: mocks.revalidateBusinessCatalogItemPage,
}));

vi.mock("@/domains/business/server/revalidate-public", () => ({
  revalidateBusinessPublicPagesById: mocks.revalidateBusinessPublicPagesById,
}));

import {
  ContentModerationError,
  ContentModerationUnavailableError,
} from "@/shared/lib/moderation";
import {
  catalogUpdateChangesContent,
  catalogUpdateIsHideOnly,
  catalogUpdateIsRepublishOnly,
  moderateAndFinalizeCatalogItem,
} from "@/domains/business/server/catalog-item-moderation";

describe("catalog-item-moderation helpers", () => {
  test("detects content field changes", () => {
    expect(catalogUpdateChangesContent({ name: "x" })).toBe(true);
    expect(catalogUpdateChangesContent({ status: "hidden" })).toBe(false);
  });

  test("detects hide-only updates", () => {
    expect(catalogUpdateIsHideOnly({ status: "hidden" })).toBe(true);
    expect(catalogUpdateIsHideOnly({ status: "hidden", name: "x" })).toBe(false);
  });

  test("detects republish-only updates", () => {
    expect(catalogUpdateIsRepublishOnly({ status: "active" })).toBe(true);
    expect(catalogUpdateIsRepublishOnly({ status: "active", name: "x" })).toBe(
      false,
    );
  });
});

describe("moderateAndFinalizeCatalogItem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getBusinessById.mockResolvedValue({ id: 1, slug: "demo-salon" });
    mocks.setServiceStatus.mockResolvedValue({ id: 1, status: "active" });
  });

  test("sets active and revalidates when text is allowed", async () => {
    mocks.assertTextAllowed.mockResolvedValue(undefined);
    await moderateAndFinalizeCatalogItem({
      kind: "service",
      id: 1,
      businessId: 1,
      slug: "haircut",
      fields: [{ name: "service name", text: "Haircut" }],
    });
    expect(mocks.setServiceStatus).toHaveBeenCalledWith(1, "active");
    expect(mocks.revalidateBusinessCatalogItemPage).toHaveBeenCalled();
  });

  test("sets rejected when content is blocked", async () => {
    mocks.assertTextAllowed.mockRejectedValue(
      new ContentModerationError({
        reason: "local-policy",
        surface: "catalog",
      }),
    );
    await moderateAndFinalizeCatalogItem({
      kind: "service",
      id: 1,
      businessId: 1,
      slug: "haircut",
      fields: [{ name: "service name", text: "bad" }],
    });
    expect(mocks.setServiceStatus).toHaveBeenCalledWith(1, "rejected");
    expect(mocks.revalidateBusinessCatalogItemPage).not.toHaveBeenCalled();
  });

  test("leaves pending when moderation is unavailable", async () => {
    mocks.assertTextAllowed.mockRejectedValue(
      new ContentModerationUnavailableError("catalog"),
    );
    await moderateAndFinalizeCatalogItem({
      kind: "product",
      id: 2,
      businessId: 1,
      slug: "item",
      fields: [{ name: "product name", text: "Item" }],
    });
    expect(mocks.setProductStatus).not.toHaveBeenCalled();
  });
});
