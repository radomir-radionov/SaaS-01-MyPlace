import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import {
  hasSupabaseAuthCookies,
  isProtectedPath,
  legacyShellRedirectPath,
  parseLocalePathname,
  resolveAuthRedirectTarget,
  sanitizeNextPath,
  signedInShouldLeaveAuthSurface,
  withLocalePrefix,
} from "@/shared/i18n/auth-paths";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;

/**
 * Copies `Set-Cookie` headers from one response onto another so cookie
 * options (`HttpOnly`, `Path`, `SameSite`, `Secure`, expiry) are preserved on
 * redirects. `response.cookies.set(name, value)` would drop those options.
 */
function copySetCookieHeaders(from: NextResponse, to: NextResponse) {
  const cookies = from.headers.getSetCookie?.() ?? [];
  if (cookies.length === 0) {
    const legacy = from.headers.get("set-cookie");
    if (legacy) {
      to.headers.append("set-cookie", legacy);
    }
    return;
  }
  for (const cookie of cookies) {
    to.headers.append("set-cookie", cookie);
  }
}

/**
 * Refreshes the session, applies auth redirects (protected routes when configured,
 * signed-in users away from auth surfaces), and writes auth cookies onto the
 * response (or redirect) so Set-Cookie is preserved.
 *
 * The OAuth `code` is **not** exchanged here — that happens in
 * `/[locale]/auth/callback/route.ts` so the single-use code is consumed
 * exactly once with full error visibility.
 */
export async function updateSession(
  request: NextRequest,
  response: NextResponse,
): Promise<NextResponse> {
  if (!supabaseUrl || !supabaseKey) {
    return response;
  }

  const pathname = request.nextUrl.pathname;
  const parsed = parseLocalePathname(pathname);
  const { locale, pathWithoutLocale } = parsed;

  // The OAuth callback handler owns the post-exchange redirect; don't intercept.
  if (pathWithoutLocale === "/auth/callback") {
    return response;
  }

  const shellRedirect = legacyShellRedirectPath(pathWithoutLocale);
  if (shellRedirect !== pathWithoutLocale) {
    const url = request.nextUrl.clone();
    url.pathname = withLocalePrefix(locale, shellRedirect);
    const redirect = NextResponse.redirect(url);
    copySetCookieHeaders(response, redirect);
    return redirect;
  }

  const authCookies = hasSupabaseAuthCookies(request);
  const onProtected = isProtectedPath(pathWithoutLocale);

  // No Supabase session cookies: cannot be signed in; skip getUser entirely.
  if (!authCookies) {
    if (onProtected) {
      const next = `${pathname}${request.nextUrl.search}`;
      const safe = sanitizeNextPath(next, locale);
      const url = request.nextUrl.clone();
      url.pathname = withLocalePrefix(locale, "/sign-in");
      url.search = safe ? `next=${encodeURIComponent(safe)}` : "";
      const redirect = NextResponse.redirect(url);
      copySetCookieHeaders(response, redirect);
      return redirect;
    }
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    if (signedInShouldLeaveAuthSurface(pathWithoutLocale)) {
      const destination = resolveAuthRedirectTarget(
        request.nextUrl.searchParams.get("next"),
        locale,
      );
      const redirect = NextResponse.redirect(new URL(destination, request.url));
      copySetCookieHeaders(response, redirect);
      return redirect;
    }
  } else if (onProtected) {
    const next = `${pathname}${request.nextUrl.search}`;
    const safe = sanitizeNextPath(next, locale);
    const url = request.nextUrl.clone();
    url.pathname = withLocalePrefix(locale, "/sign-in");
    url.search = safe ? `next=${encodeURIComponent(safe)}` : "";
    const redirect = NextResponse.redirect(url);
    copySetCookieHeaders(response, redirect);
    return redirect;
  }

  return response;
}
