export function parsePriceInput(value: string): number | null {
  const raw = value.trim();
  if (raw.length === 0) return null;
  const normalised = raw.replace(",", ".");
  const parsed = Number(normalised);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}

export function parsePriceRangeInput(value: string): {
  minPrice: number | null;
  maxPrice: number | null;
} {
  const raw = value.trim();
  if (raw.length === 0) return { minPrice: null, maxPrice: null };

  const matches = raw.match(/(\d+(?:[.,]\d+)?)/g);
  if (!matches || matches.length === 0) return { minPrice: null, maxPrice: null };

  const min = matches[0] ? parsePriceInput(matches[0]) : null;
  const max = matches[1] ? parsePriceInput(matches[1]) : null;

  if (min !== null && max !== null && min > max) {
    return { minPrice: max, maxPrice: min };
  }

  return { minPrice: min, maxPrice: max };
}

export function parseItemPrice(value: string): number | null {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}

export function itemPriceMatchesRange(
  price: string,
  minPrice: number | null,
  maxPrice: number | null,
): boolean {
  if (minPrice === null && maxPrice === null) return true;

  const parsed = parseItemPrice(price);
  if (parsed === null) return false;
  if (minPrice !== null && parsed < minPrice) return false;
  if (maxPrice !== null && parsed > maxPrice) return false;
  return true;
}
