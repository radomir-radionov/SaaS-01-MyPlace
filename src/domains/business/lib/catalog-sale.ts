/** Parse a catalog price field to a finite number, or null. */
export function parseCatalogPriceAmount(
  value: string | number | null | undefined,
): number | null {
  if (value == null) return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  const trimmed = value
    .trim()
    .replace(/[^0-9.,-]/g, "")
    .replace(",", ".");
  if (!trimmed) return null;
  const amount = Number(trimmed);
  return Number.isFinite(amount) ? amount : null;
}

/**
 * Sale is on when compare-at (was) is a number strictly greater than the current price.
 */
export function isCatalogItemOnSale(
  price: string | number,
  compareAtPrice: string | number | null | undefined,
): boolean {
  const current = parseCatalogPriceAmount(price);
  const was = parseCatalogPriceAmount(compareAtPrice);
  return current != null && was != null && was > current;
}

/** Persist compare-at only when it is a valid sale (greater than current price). */
export function normalizeCatalogCompareAtPrice(
  price: string | number,
  compareAtPrice: string | number | null | undefined,
): string | null {
  if (compareAtPrice == null) return null;
  if (typeof compareAtPrice === "string" && !compareAtPrice.trim()) return null;
  if (!isCatalogItemOnSale(price, compareAtPrice)) return null;
  const amount = parseCatalogPriceAmount(compareAtPrice);
  return amount == null ? null : String(amount);
}
