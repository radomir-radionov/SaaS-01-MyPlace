export const REQUEST_CATALOG_ITEM_KEYS_COOKIE = "myplace-client-request-items";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/** Parse request item keys mirrored from localStorage for SSR / LCP prefetch. */
export function parseRequestCatalogItemKeysCookie(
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

export function serializeRequestCatalogItemKeysCookie(
  keys: Iterable<string>,
): string {
  return encodeURIComponent(JSON.stringify([...keys]));
}

/** Keeps a request-visible copy of requests for the requests page LCP path. */
export function writeRequestCatalogItemKeysCookie(
  keys: ReadonlySet<string>,
): void {
  if (typeof document === "undefined") return;
  const value = serializeRequestCatalogItemKeysCookie(keys);
  document.cookie = `${REQUEST_CATALOG_ITEM_KEYS_COOKIE}=${value}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
}
