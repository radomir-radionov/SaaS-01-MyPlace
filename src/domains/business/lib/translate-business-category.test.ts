import { describe, expect, it } from "vitest";

import { BUSINESS_CATEGORIES } from "@/domains/business/business-categories";
import {
  BUSINESS_CATEGORY_LABELS_RU,
  businessCategoryToI18nKey,
  getBusinessCategoryI18nKey,
  translateBusinessCategoryForLocale,
} from "@/domains/business/lib/translate-business-category";

describe("translateBusinessCategoryForLocale", () => {
  it("returns Russian labels for preset categories", () => {
    expect(translateBusinessCategoryForLocale("Beauty", "ru")).toBe("Красота");
    expect(translateBusinessCategoryForLocale("Handmade", "ru")).toBe("Ремесло");
    expect(translateBusinessCategoryForLocale("Beauty", "en")).toBe("Beauty");
  });

  it("translates legacy demo labels via canonicalize", () => {
    expect(translateBusinessCategoryForLocale("Beauty & Care", "ru")).toBe(
      "Красота",
    );
    expect(translateBusinessCategoryForLocale("Handmade & Gifts", "ru")).toBe(
      "Ремесло",
    );
    expect(translateBusinessCategoryForLocale("Beauty & Care", "en")).toBe(
      "Beauty",
    );
  });

  it("returns custom categories unchanged", () => {
    expect(
      translateBusinessCategoryForLocale("My Custom Shop", "ru"),
    ).toBe("My Custom Shop");
  });

  it("covers every preset category", () => {
    for (const category of BUSINESS_CATEGORIES) {
      const key = businessCategoryToI18nKey(category);
      expect(BUSINESS_CATEGORY_LABELS_RU[key], category).toBeTruthy();
      expect(getBusinessCategoryI18nKey(category)).toBe(key);
    }
  });
});
