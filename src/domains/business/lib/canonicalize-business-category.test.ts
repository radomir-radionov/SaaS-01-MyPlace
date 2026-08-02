import { describe, expect, it } from "vitest";

import {
  BUSINESS_CATEGORY_BEAUTY,
  BUSINESS_CATEGORY_CONSULTATIONS,
  BUSINESS_CATEGORY_FITNESS,
  BUSINESS_CATEGORY_HANDMADE,
  BUSINESS_CATEGORY_FLOWERS,
  BUSINESS_CATEGORY_JEWELRY,
  BUSINESS_CATEGORY_EVENTS,
  BUSINESS_CATEGORY_PHOTOGRAPHY_VIDEO,
  BUSINESS_CATEGORY_SPA_COSMETOLOGY,
  BUSINESS_CATEGORY_OTHER,
} from "@/domains/business/business-categories";
import { canonicalizeBusinessCategory } from "@/domains/business/lib/canonicalize-business-category";
import { categoryMatchesFilter } from "@/domains/business/lib/catalog-filters";

describe("canonicalizeBusinessCategory", () => {
  it("maps legacy beauty labels to Beauty", () => {
    expect(canonicalizeBusinessCategory("Hair Salon")).toBe(
      BUSINESS_CATEGORY_BEAUTY,
    );
    expect(canonicalizeBusinessCategory("Beauty & Care")).toBe(
      BUSINESS_CATEGORY_BEAUTY,
    );
  });

  it("maps legacy maker labels to Handmade", () => {
    expect(canonicalizeBusinessCategory("Handmade & Crafts")).toBe(
      BUSINESS_CATEGORY_HANDMADE,
    );
    expect(canonicalizeBusinessCategory("Handmade & Gifts")).toBe(
      BUSINESS_CATEGORY_HANDMADE,
    );
  });

  it("maps legacy flowers and jewelry labels to new presets", () => {
    expect(canonicalizeBusinessCategory("Gifts & Flowers")).toBe(
      BUSINESS_CATEGORY_FLOWERS,
    );
    expect(canonicalizeBusinessCategory("Jewelry")).toBe(
      BUSINESS_CATEGORY_JEWELRY,
    );
  });

  it("maps legacy spa labels to Spa & Cosmetology", () => {
    expect(canonicalizeBusinessCategory("Spa & Wellness")).toBe(
      BUSINESS_CATEGORY_SPA_COSMETOLOGY,
    );
    expect(canonicalizeBusinessCategory("Massage Therapy")).toBe(
      BUSINESS_CATEGORY_SPA_COSMETOLOGY,
    );
  });

  it("maps legacy fitness labels to Fitness", () => {
    expect(canonicalizeBusinessCategory("Fitness & Gym")).toBe(
      BUSINESS_CATEGORY_FITNESS,
    );
    expect(canonicalizeBusinessCategory("Yoga & Pilates")).toBe(
      BUSINESS_CATEGORY_FITNESS,
    );
  });

  it("maps legacy consulting label to Consultations", () => {
    expect(canonicalizeBusinessCategory("Business Consulting")).toBe(
      BUSINESS_CATEGORY_CONSULTATIONS,
    );
  });

  it("maps legacy event labels to Events", () => {
    expect(canonicalizeBusinessCategory("Event Planning")).toBe(
      BUSINESS_CATEGORY_EVENTS,
    );
    expect(canonicalizeBusinessCategory("Wedding Services")).toBe(
      BUSINESS_CATEGORY_EVENTS,
    );
  });

  it("maps legacy photography label to Photography & Video", () => {
    expect(canonicalizeBusinessCategory("Photography & Video")).toBe(
      BUSINESS_CATEGORY_PHOTOGRAPHY_VIDEO,
    );
  });

  it("maps other legacy presets to Other", () => {
    expect(canonicalizeBusinessCategory("Accounting & Tax")).toBe(
      BUSINESS_CATEGORY_OTHER,
    );
  });
});

describe("categoryMatchesFilter", () => {
  it("matches legacy business category against canonical filter", () => {
    expect(
      categoryMatchesFilter("Hair Salon", [BUSINESS_CATEGORY_BEAUTY]),
    ).toBe(true);
  });
});
