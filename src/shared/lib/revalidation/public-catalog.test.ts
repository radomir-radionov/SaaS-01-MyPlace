import { beforeEach, describe, expect, test, vi } from "vitest";

const { revalidatePathMock, revalidateTagMock } = vi.hoisted(() => ({
  revalidatePathMock: vi.fn(),
  revalidateTagMock: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
  revalidateTag: revalidateTagMock,
}));

import {
  revalidateBusinessCatalogItemPage,
  revalidateBusinessPublicPages,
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
    revalidateBusinessPublicPages("demo-salon");

    const paths = revalidatePathMock.mock.calls.map(([path]) => path);
    expect(paths).toContain("/business/demo-salon");
    expect(paths).toContain("/ru/business/demo-salon");
    expect(paths).toContain("/business/demo-salon/reviews");
    expect(paths).toContain("/ru/business/demo-salon/reviews");
    expect(paths).not.toContain("/");
    expect(paths).not.toContain("/ru");
  });

  test("revalidateBusinessPublicPages can include home when listings change", () => {
    revalidateBusinessPublicPages("demo-salon", { includeHome: true });

    const paths = revalidatePathMock.mock.calls.map(([path]) => path);
    expect(paths).toContain("/");
    expect(paths).toContain("/ru");
    expect(paths).toContain("/business/demo-salon");
  });

  test("revalidateBusinessCatalogItemPage busts item and business paths", () => {
    revalidateBusinessCatalogItemPage("demo-salon", "latte", "product");

    const paths = revalidatePathMock.mock.calls.map(([path]) => path);
    expect(paths).toContain("/business/demo-salon/products/latte");
    expect(paths).toContain("/business/demo-salon");
    expect(paths).not.toContain("/");
  });
});
