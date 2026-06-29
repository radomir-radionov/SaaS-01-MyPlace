export const FAVORITE_CATALOG_ITEM_KEYS_COOKIE = "myplace-client-favorite-items";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/** Parse favorite item keys mirrored from localStorage for SSR / LCP prefetch. */
export function parseFavoriteCatalogItemKeysCookie(
  value: string | undefined,
): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is string => typeof entry === "string");
  } catch {
    return [];
  }
}

export function serializeFavoriteCatalogItemKeysCookie(
  keys: Iterable<string>,
): string {
  return encodeURIComponent(JSON.stringify([...keys]));
}

/** Keeps a request-visible copy of favorites for the favorites page LCP path. */
export function writeFavoriteCatalogItemKeysCookie(
  keys: ReadonlySet<string>,
): void {
  if (typeof document === "undefined") return;
  const value = serializeFavoriteCatalogItemKeysCookie(keys);
  document.cookie = `${FAVORITE_CATALOG_ITEM_KEYS_COOKIE}=${value}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
}
