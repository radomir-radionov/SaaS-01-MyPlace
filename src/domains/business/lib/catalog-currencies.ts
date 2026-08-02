import { z } from "zod";

export const CATALOG_CURRENCY_CODES = ["BYN", "USD", "EUR", "RUB"] as const;

export type CatalogCurrencyCode = (typeof CATALOG_CURRENCY_CODES)[number];

export const DEFAULT_CATALOG_CURRENCY: CatalogCurrencyCode = "BYN";

export const catalogCurrencySchema = z.enum(CATALOG_CURRENCY_CODES);

export function isCatalogCurrencyCode(
  value: string,
): value is CatalogCurrencyCode {
  return (CATALOG_CURRENCY_CODES as readonly string[]).includes(value);
}

export function normalizeCatalogCurrency(
  value: string | null | undefined,
): CatalogCurrencyCode {
  if (value && isCatalogCurrencyCode(value)) return value;
  return DEFAULT_CATALOG_CURRENCY;
}
