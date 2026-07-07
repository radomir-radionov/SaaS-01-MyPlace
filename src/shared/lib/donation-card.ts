export type DonationCard = Readonly<{
  bank: string;
  number: string;
}>;

/** Public transfer cards shown on the Monetization → Support section. */
export const DEFAULT_DONATION_CARDS: readonly DonationCard[] = [
  {
    bank: "Alfa-Bank (Belarus)",
    number: "4585220013227094",
  },
  {
    bank: "Priorbank (Belarus)",
    number: "4916989645311316",
  },
] as const;

function normalizeCardNumber(raw: string): string {
  return raw.replace(/\D/g, "");
}

function isValidCardNumber(digits: string): boolean {
  return digits.length >= 12;
}

function parseDonationCardsFromEnv(): DonationCard[] | null {
  const raw = process.env.NEXT_PUBLIC_DONATION_CARDS?.trim();
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;

    const cards: DonationCard[] = [];
    for (const entry of parsed) {
      if (
        typeof entry !== "object" ||
        entry == null ||
        typeof (entry as { bank?: unknown }).bank !== "string" ||
        typeof (entry as { number?: unknown }).number !== "string"
      ) {
        continue;
      }
      const number = normalizeCardNumber((entry as { number: string }).number);
      if (!isValidCardNumber(number)) continue;
      cards.push({
        bank: (entry as { bank: string }).bank.trim(),
        number,
      });
    }

    return cards.length > 0 ? cards : null;
  } catch {
    return null;
  }
}

/** Legacy single-card env — used only when `NEXT_PUBLIC_DONATION_CARDS` is unset. */
function parseLegacyDonationCardFromEnv(): DonationCard[] {
  const raw = process.env.NEXT_PUBLIC_DONATION_CARD_NUMBER?.trim() ?? "";
  const number = normalizeCardNumber(raw);
  if (!isValidCardNumber(number)) return [];
  return [{ bank: "Card", number }];
}

export function getDonationCards(): DonationCard[] {
  const fromJson = parseDonationCardsFromEnv();
  if (fromJson && fromJson.length > 0) return fromJson;

  const fromLegacy = parseLegacyDonationCardFromEnv();
  if (fromLegacy.length > 0) return fromLegacy;

  return [...DEFAULT_DONATION_CARDS];
}

export function hasDonationCards(): boolean {
  return getDonationCards().length > 0;
}

export function formatDonationCardNumber(digits: string): string {
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

/** @deprecated Use `getDonationCards` instead. */
export function getDonationCardNumber(): string {
  return getDonationCards()[0]?.number ?? "";
}

/** @deprecated Use `hasDonationCards` instead. */
export function hasDonationCardNumber(): boolean {
  return hasDonationCards();
}
