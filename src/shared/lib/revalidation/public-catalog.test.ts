import { beforeEach, describe, expect, test, vi } from "vitest";

const { revalidatePathMock, revalidateTagMock, getBusinessByIdMock } = vi.hoisted(() => ({
  revalidatePathMock: vi.fn(),
  revalidateTagMock: vi.fn(),
  getBusinessByIdMock: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
  revalidateTag: revalidateTagMock,
}));

vi.mock("@/domains/business/server", () => ({
  getBusinessById: getBusinessByIdMock,
}));

import {
  revalidateBusinessCatalogItemPage,
  revalidateBusinessPublicPages,
  revalidateBusinessPublicPagesById,
  revalidateHomePages,
} from "@/shared/lib/revalidation/public-catalog";

describe("public-catalog revalidation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("revalidateHomePages busts both locales and catalog cache tags", () => {
    revalidateHomePages();

    expect(revalidateTagMock).toHaveBeenCalledWith("catalog-facets", "max");
    expect(revalidateTagMock).toHaveBeenCalledWith("catalog-pages", "max");
    expect(revalidatePathMock).toHaveBeenCalledTimes(2);
    expect(revalidatePathMock).toHaveBeenCalledWith("/");
    expect(revalidatePathMock).toHaveBeenCalledWith("/ru");
  });

  test("revalidateBusinessPublicPages busts business paths only by default", () => {
    revalidateBusinessPublicPages("demo-cafe");

    const paths = revalidatePathMock.mock.calls.map(([path]) => path);
    expect(paths).toContain("/business/demo-cafe");
    expect(paths).toContain("/ru/business/demo-cafe");
    expect(paths).toContain("/business/demo-cafe/reviews");
    expect(paths).toContain("/ru/business/demo-cafe/reviews");
    expect(paths).not.toContain("/");
    expect(paths).not.toContain("/ru");
  });

  test("revalidateBusinessPublicPages can include home when listings change", () => {
    revalidateBusinessPublicPages("demo-cafe", { includeHome: true });

    const paths = revalidatePathMock.mock.calls.map(([path]) => path);
    expect(paths).toContain("/");
    expect(paths).toContain("/ru");
    expect(paths).toContain("/business/demo-cafe");
  });

  test("revalidateBusinessCatalogItemPage busts item and business paths", () => {
    revalidateBusinessCatalogItemPage("demo-cafe", "latte", "product");

    const paths = revalidatePathMock.mock.calls.map(([path]) => path);
    expect(paths).toContain("/business/demo-cafe/products/latte");
    expect(paths).toContain("/business/demo-cafe");
    expect(paths).not.toContain("/");
  });

  test("revalidateBusinessPublicPagesById resolves slug from business id", async () => {
    getBusinessByIdMock.mockResolvedValue({ slug: "demo-cafe" });

    await revalidateBusinessPublicPagesById(42, { includeHome: true });

    expect(getBusinessByIdMock).toHaveBeenCalledWith(42);
    expect(revalidatePathMock).toHaveBeenCalledWith("/business/demo-cafe");
    expect(revalidatePathMock).toHaveBeenCalledWith("/");
  });

  test("revalidateBusinessPublicPagesById no-ops when business missing", async () => {
    getBusinessByIdMock.mockResolvedValue(null);

    await revalidateBusinessPublicPagesById(99);

    expect(revalidatePathMock).not.toHaveBeenCalled();
  });
});
