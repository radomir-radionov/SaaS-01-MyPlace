import { routing } from "@/shared/i18n/routing";

export function isSupportedLocale(
  segment: string,
): segment is (typeof routing.locales)[number] {
  return (routing.locales as readonly string[]).includes(segment);
}

export type ParsedLocalePath = {
  locale: string;
  pathWithoutLocale: string;
};

/**
 * With `localePrefix: "always"`, pathname is like `/en/dashboard`.
 */
export function parseLocalePathname(pathname: string): ParsedLocalePath | null {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return null;
  const first = segments[0];
  if (!isSupportedLocale(first)) return null;
  const rest = segments.slice(1);
  const pathWithoutLocale = rest.length === 0 ? "/" : `/${rest.join("/")}`;
  return { locale: first, pathWithoutLocale };
}

export function isProtectedPath(pathWithoutLocale: string): boolean {
  return (
    pathWithoutLocale === "/dashboard" ||
    pathWithoutLocale.startsWith("/dashboard/")
  );
}

/** Paths where an already signed-in user is sent to the dashboard (not `/auth/reset-password`). */
const SIGNED_IN_LEAVE_TO_DASHBOARD = new Set([
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/auth/callback",
]);

export function signedInShouldLeaveAuthSurface(
  pathWithoutLocale: string,
): boolean {
  return SIGNED_IN_LEAVE_TO_DASHBOARD.has(pathWithoutLocale);
}

/**
 * Safe `next` for post-login redirect: same-site path only, locale-prefixed preferred.
 */
export function sanitizeNextPath(
  next: string | null,
  locale: string,
): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  if (next.includes("://")) return null;
  const parsed = parseLocalePathname(next);
  if (parsed) return next;
  if (next.startsWith(`/${locale}/`)) return next;
  if (next.startsWith("/dashboard")) return `/${locale}${next}`;
  return `/${locale}${next.startsWith("/") ? next : `/${next}`}`;
}

/** Path for `next-intl` router (no locale prefix), from a stored `next` URL segment. */
export function nextParamToAppHref(nextPath: string): string {
  const parsed = parseLocalePathname(nextPath);
  if (parsed) {
    return parsed.pathWithoutLocale === "/" ? "/" : parsed.pathWithoutLocale;
  }
  return nextPath.startsWith("/") ? nextPath : `/${nextPath}`;
}
