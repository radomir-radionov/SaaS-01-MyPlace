import { routing } from "./routing";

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
 * Resolves locale + app path from the request pathname.
 * With `localePrefix: "as-needed"`, default locale routes have no prefix (`/`, `/about`, …);
 * Russian keeps `/ru/...`. Explicit `/en/...` is still parsed as English.
 */
export function parseLocalePathname(pathname: string): ParsedLocalePath {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return { locale: routing.defaultLocale, pathWithoutLocale: "/" };
  }

  const first = segments[0];
  if (isSupportedLocale(first)) {
    const rest = segments.slice(1);
    const pathWithoutLocale = rest.length === 0 ? "/" : `/${rest.join("/")}`;
    return { locale: first, pathWithoutLocale };
  }

  return {
    locale: routing.defaultLocale,
    pathWithoutLocale: pathname.startsWith("/") ? pathname : `/${pathname}`,
  };
}

/** Public pathname for redirects / absolute URLs (`as-needed`: no prefix for default locale). */
export function withLocalePrefix(
  locale: string,
  pathWithoutLocale: string,
): string {
  const normalized =
    pathWithoutLocale === "" || pathWithoutLocale === "/"
      ? "/"
      : pathWithoutLocale.startsWith("/")
        ? pathWithoutLocale
        : `/${pathWithoutLocale}`;

  if (locale === routing.defaultLocale) {
    return normalized;
  }
  if (normalized === "/") {
    return `/${locale}`;
  }
  return `/${locale}${normalized}`;
}

/** Browse-shell routes that require a Supabase session (proxy + layout). */
export const SHELL_SESSION_REQUIRED_EXACT_PATHS = [
  "/profile",
  "/cart",
  "/favorites",
  "/following",
  "/requests",
  "/your-page",
  "/overview",
] as const;

/** Prefixes (path equals prefix or starts with `prefix/`). */
export const SHELL_SESSION_REQUIRED_PREFIX_PATHS = ["/pages", "/help"] as const;

function matchesProtectedPrefix(
  pathWithoutLocale: string,
  prefix: string,
): boolean {
  return (
    pathWithoutLocale === prefix || pathWithoutLocale.startsWith(`${prefix}/`)
  );
}

/** App routes gated at the proxy layer; public marketing/catalog pages stay open. */
export function isProtectedPath(pathWithoutLocale: string): boolean {
  if (
    (SHELL_SESSION_REQUIRED_EXACT_PATHS as readonly string[]).includes(
      pathWithoutLocale,
    )
  ) {
    return true;
  }
  return SHELL_SESSION_REQUIRED_PREFIX_PATHS.some((prefix) =>
    matchesProtectedPrefix(pathWithoutLocale, prefix),
  );
}

/** Old `/dashboard/*` paths from before the `(shell)` route group. */
const LEGACY_SHELL_PATH_REDIRECTS: Readonly<Record<string, string>> = {
  "/dashboard": "/",
  "/dashboard/settings": "/settings",
};

/**
 * Maps legacy dashboard URLs to their `(shell)` equivalents.
 * Returns `pathWithoutLocale` unchanged when no redirect applies.
 */
export function legacyShellRedirectPath(pathWithoutLocale: string): string {
  return LEGACY_SHELL_PATH_REDIRECTS[pathWithoutLocale] ?? pathWithoutLocale;
}

/**
 * Whether the request carries Supabase Auth cookies (including chunked
 * `*-auth-token.N` names). Used to skip `getUser()` for anonymous public pages.
 */
export function hasSupabaseAuthCookies(request: {
  cookies: { getAll: () => readonly { name: string }[] };
}): boolean {
  return request.cookies.getAll().some(({ name }) => name.includes("auth-token"));
}

/**
 * Auth surfaces where a signed-in user is redirected to home (`/`)
 * (`/auth/reset-password` stays reachable).
 */
const SIGNED_IN_LEAVE_AUTH_SURFACES = new Set([
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/auth/callback",
]);

export function signedInShouldLeaveAuthSurface(
  pathWithoutLocale: string,
): boolean {
  return SIGNED_IN_LEAVE_AUTH_SURFACES.has(pathWithoutLocale);
}

/** Removes OAuth PKCE params so `next` after sign-in does not preserve one-time codes. */
export function stripOAuthParamsFromRelativePath(next: string): string {
  try {
    const u = new URL(next, "http://internal.invalid");
    u.searchParams.delete("code");
    u.searchParams.delete("state");
    return `${u.pathname}${u.search}`;
  } catch {
    return next;
  }
}

/**
 * Safe `next` for post-login redirect: same-site path only, locale prefix per routing config.
 */
function normalizeAppPath(pathWithoutLocale: string): string {
  return pathWithoutLocale === "/" ? "/" : pathWithoutLocale;
}

export function sanitizeNextPath(
  next: string | null,
  locale: string,
): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  if (next.includes("://")) return null;
  const cleaned = stripOAuthParamsFromRelativePath(next);
  const parsed = parseLocalePathname(cleaned);
  return withLocalePrefix(locale, normalizeAppPath(parsed.pathWithoutLocale));
}

export function resolveAuthRedirectTarget(
  next: string | null,
  locale: string,
): string {
  return sanitizeNextPath(next, locale) ?? withLocalePrefix(locale, "/");
}

/** Path for `next-intl` router (no locale prefix), from a stored `next` URL segment. */
export function nextParamToAppHref(nextPath: string): string {
  const cleaned = stripOAuthParamsFromRelativePath(nextPath);
  const parsed = parseLocalePathname(cleaned);
  return normalizeAppPath(parsed.pathWithoutLocale);
}
