import { describe, expect, test, vi } from "vitest";

import {
  DEFAULT_DONATION_CARDS,
  formatDonationCardNumber,
  getDonationCards,
  hasDonationCards,
} from "./donation-card";

describe("donation-card", () => {
  test("formats digits in groups of four", () => {
    expect(formatDonationCardNumber("4916980012345678")).toBe(
      "4916 9800 1234 5678",
    );
  });

  test("returns default Belarus cards when env is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_DONATION_CARDS", "");
    vi.stubEnv("NEXT_PUBLIC_DONATION_CARD_NUMBER", "");
    expect(getDonationCards()).toEqual([...DEFAULT_DONATION_CARDS]);
    expect(hasDonationCards()).toBe(true);
    vi.unstubAllEnvs();
  });

  test("reads cards from NEXT_PUBLIC_DONATION_CARDS JSON", () => {
    vi.stubEnv(
      "NEXT_PUBLIC_DONATION_CARDS",
      JSON.stringify([
        { bank: "Test Bank", number: "4916 9800 1234 5678" },
      ]),
    );
    expect(getDonationCards()).toEqual([
      { bank: "Test Bank", number: "4916980012345678" },
    ]);
    vi.unstubAllEnvs();
  });

  test("falls back to legacy single-card env", () => {
    vi.stubEnv("NEXT_PUBLIC_DONATION_CARDS", "");
    vi.stubEnv("NEXT_PUBLIC_DONATION_CARD_NUMBER", "4916 9800 1234 5678");
    expect(getDonationCards()).toEqual([
      { bank: "Card", number: "4916980012345678" },
    ]);
    vi.unstubAllEnvs();
  });
});
