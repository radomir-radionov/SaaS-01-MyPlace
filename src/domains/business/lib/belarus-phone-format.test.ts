import { describe, expect, it } from "vitest";

import {
  belarusPhoneToTelHref,
  formatBelarusPhoneInput,
} from "@/domains/business/lib/belarus-phone-format";

describe("formatBelarusPhoneInput", () => {
  it("returns empty for empty input", () => {
    expect(formatBelarusPhoneInput("")).toBe("");
    expect(formatBelarusPhoneInput("   ")).toBe("");
  });

  it("formats compact digits into +375 XX XXXXXXX", () => {
    expect(formatBelarusPhoneInput("+375291435647")).toBe("+375 29 1435647");
    expect(formatBelarusPhoneInput("375291435647")).toBe("+375 29 1435647");
  });

  it("reformats partial and legacy punctuation", () => {
    expect(formatBelarusPhoneInput("+375 17 200-10-00")).toBe(
      "+375 17 2001000",
    );
  });

  it("caps at 12 digits total", () => {
    expect(formatBelarusPhoneInput("37529143564789")).toBe("+375 29 1435647");
  });
});

describe("belarusPhoneToTelHref", () => {
  it("strips spaces for tel links", () => {
    expect(belarusPhoneToTelHref("+375 29 1435647")).toBe("+375291435647");
  });
});
