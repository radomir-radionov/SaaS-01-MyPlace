import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import {
  isProtectedPath,
  parseLocalePathname,
  sanitizeNextPath,
  signedInShouldLeaveAuthSurface,
} from "@/shared/lib/i18n/auth-paths";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;

function copyCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie.name, cookie.value);
  });
}

/**
 * Refreshes the session, exchanges OAuth code when present, applies auth redirects,
 * and writes auth cookies onto the response (or redirect) so Set-Cookie is preserved.
 * Call after building the intl `NextResponse` from next-intl.
 */
export async function updateSession(
  request: NextRequest,
  response: NextResponse,
): Promise<NextResponse> {
  if (!supabaseUrl || !supabaseKey) {
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    await supabase.auth.exchangeCodeForSession(code);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const parsed = parseLocalePathname(pathname);
  if (!parsed) {
    return response;
  }

  const { locale, pathWithoutLocale } = parsed;

  if (user) {
    if (signedInShouldLeaveAuthSurface(pathWithoutLocale)) {
      const url = request.nextUrl.clone();
      url.pathname = `/${locale}/dashboard`;
      url.search = "";
      const redirect = NextResponse.redirect(url);
      copyCookies(response, redirect);
      return redirect;
    }
    if (code) {
      const url = request.nextUrl.clone();
      url.searchParams.delete("code");
      url.searchParams.delete("state");
      const redirect = NextResponse.redirect(url);
      copyCookies(response, redirect);
      return redirect;
    }
  } else if (isProtectedPath(pathWithoutLocale)) {
    const next = `${pathname}${request.nextUrl.search}`;
    const safe = sanitizeNextPath(next, locale);
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}/sign-in`;
    url.search = safe ? `next=${encodeURIComponent(safe)}` : "";
    const redirect = NextResponse.redirect(url);
    copyCookies(response, redirect);
    return redirect;
  }

  return response;
}
