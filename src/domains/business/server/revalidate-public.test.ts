import { beforeEach, describe, expect, test, vi } from "vitest";

const { revalidatePathMock, revalidateTagMock, getBusinessByIdMock } = vi.hoisted(
  () => ({
    revalidatePathMock: vi.fn(),
    revalidateTagMock: vi.fn(),
    getBusinessByIdMock: vi.fn(),
  }),
);

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
  revalidateTag: revalidateTagMock,
}));

vi.mock("@/domains/business/server", () => ({
  getBusinessById: getBusinessByIdMock,
}));

import { revalidateBusinessPublicPagesById } from "@/domains/business/server/revalidate-public";

describe("revalidateBusinessPublicPagesById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("resolves slug from business id", async () => {
    getBusinessByIdMock.mockResolvedValue({ slug: "demo-salon" });

    await revalidateBusinessPublicPagesById(42, { includeHome: true });

    expect(getBusinessByIdMock).toHaveBeenCalledWith(42);
    expect(revalidatePathMock).toHaveBeenCalledWith("/business/demo-salon");
    expect(revalidatePathMock).toHaveBeenCalledWith("/");
  });

  test("no-ops when business missing", async () => {
    getBusinessByIdMock.mockResolvedValue(null);

    await revalidateBusinessPublicPagesById(99);

    expect(revalidatePathMock).not.toHaveBeenCalled();
  });
});
