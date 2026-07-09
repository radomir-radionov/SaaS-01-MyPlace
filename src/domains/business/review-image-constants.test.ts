import { describe, expect, test } from "vitest";

import {
  assertReviewImageUrlsAllowed,
  INVALID_REVIEW_IMAGE_URL_ERROR,
  isAllowedReviewImageUrl,
} from "@/domains/business/review-image-constants";

describe("isAllowedReviewImageUrl", () => {
  test("accepts supabase public review-images URL for business", () => {
    expect(
      isAllowedReviewImageUrl(
        "https://xyz.supabase.co/storage/v1/object/public/review-images/42/abc.jpg",
        42,
      ),
    ).toBe(true);
  });

  test("rejects external hosts and wrong business", () => {
    expect(
      isAllowedReviewImageUrl("https://evil.example/photo.jpg", 42),
    ).toBe(false);
    expect(
      isAllowedReviewImageUrl(
        "https://xyz.supabase.co/storage/v1/object/public/review-images/99/abc.jpg",
        42,
      ),
    ).toBe(false);
  });

  test("rejects path traversal and non-image extensions", () => {
    expect(
      isAllowedReviewImageUrl(
        "https://xyz.supabase.co/storage/v1/object/public/review-images/42/../99/x.jpg",
        42,
      ),
    ).toBe(false);
    expect(
      isAllowedReviewImageUrl(
        "https://xyz.supabase.co/storage/v1/object/public/review-images/42/x.html",
        42,
      ),
    ).toBe(false);
  });

  test("assertReviewImageUrlsAllowed throws on bad url", () => {
    expect(() =>
      assertReviewImageUrlsAllowed(["https://evil.example/a.jpg"], 1),
    ).toThrow(INVALID_REVIEW_IMAGE_URL_ERROR);
  });
});
