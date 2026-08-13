import { describe, expect, test } from "vitest";

import { getContactDisplayValue } from "@/domains/business/lib/contact-display-value";

describe("getContactDisplayValue", () => {
  test("shows Instagram handle instead of the full URL", () => {
    expect(getContactDisplayValue("https://instagram.com/demosalonminsk")).toBe(
      "@demosalonminsk",
    );
    expect(
      getContactDisplayValue("https://www.instagram.com/demosalonminsk/"),
    ).toBe("@demosalonminsk");
  });

  test("shows Telegram handle instead of the full URL", () => {
    expect(getContactDisplayValue("https://t.me/demosalonminsk")).toBe(
      "@demosalonminsk",
    );
    expect(getContactDisplayValue("https://telegram.me/demosalonminsk")).toBe(
      "@demosalonminsk",
    );
  });

  test("keeps phone and email values", () => {
    expect(getContactDisplayValue("tel:+375172001000")).toBe("+375172001000");
    expect(getContactDisplayValue("mailto:salon@example.test")).toBe(
      "salon@example.test",
    );
  });

  test("keeps invite and post URLs as-is", () => {
    expect(getContactDisplayValue("https://t.me/+abc123")).toBe(
      "https://t.me/+abc123",
    );
    expect(getContactDisplayValue("https://instagram.com/p/abc")).toBe(
      "https://instagram.com/p/abc",
    );
  });
});
