import { describe, expect, test } from "vitest";

import {
  isOwnerPlaceholderBusinessEmail,
  resolveDefaultBusinessContactEmail,
} from "@/domains/business/lib/business-contact-email";

describe("business-contact-email", () => {
  test("detects owner placeholder emails", () => {
    expect(isOwnerPlaceholderBusinessEmail("owner-t-l36p0@example.com")).toBe(true);
    expect(isOwnerPlaceholderBusinessEmail("owner-cafe@example.com")).toBe(true);
    expect(isOwnerPlaceholderBusinessEmail("hello@example.com")).toBe(false);
    expect(isOwnerPlaceholderBusinessEmail("owner@myplace.by")).toBe(false);
  });

  test("resolves owner email when stored value is still a placeholder", () => {
    expect(
      resolveDefaultBusinessContactEmail(
        "owner-t-l36p0@example.com",
        "owner@myplace.by",
      ),
    ).toBe("owner@myplace.by");
  });

  test("keeps a saved public contact email", () => {
    expect(
      resolveDefaultBusinessContactEmail(
        "contact@cafe.com",
        "owner@myplace.by",
      ),
    ).toBe("contact@cafe.com");
  });
});
