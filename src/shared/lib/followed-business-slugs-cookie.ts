export const FOLLOWED_BUSINESS_SLUGS_COOKIE = "myplace-followed-business-slugs";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/** Parse followed slugs mirrored from localStorage for SSR / LCP prefetch. */
export function parseFollowedBusinessSlugsCookie(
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

export function serializeFollowedBusinessSlugsCookie(
  slugs: Iterable<string>,
): string {
  return encodeURIComponent(
    JSON.stringify([...slugs].sort((a, b) => a.localeCompare(b))),
  );
}

/** Keeps a request-visible copy of follows for the following page LCP path. */
export function writeFollowedBusinessSlugsCookie(slugs: ReadonlySet<string>): void {
  if (typeof document === "undefined") return;
  const value = serializeFollowedBusinessSlugsCookie(slugs);
  document.cookie = `${FOLLOWED_BUSINESS_SLUGS_COOKIE}=${value}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
}
