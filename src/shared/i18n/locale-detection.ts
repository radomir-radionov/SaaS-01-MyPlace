import {NextRequest} from "next/server";

/** Must match next-intl default when `localeCookie` is not disabled. */
const LOCALE_COOKIE_NAME = "NEXT_LOCALE";

/**
 * Strict locale from `Accept-Language`: Russian (any `ru*` tag) → `ru`, everything else → `en`.
 * Invalid or missing header → `ru` (default locale).
 */
export function getStrictLocaleFromAcceptLanguage(
  acceptLanguage: string | null | undefined,
): "en" | "ru" {
  if (!acceptLanguage?.trim()) return "ru";
  const segments = acceptLanguage.split(",");
  for (const segment of segments) {
    const tag = segment.split(";")[0]?.trim().toLowerCase();
    if (!tag) continue;
    const base = tag.split("-")[0];
    if (base === "ru") return "ru";
  }
  return "en";
}

/**
 * When no locale cookie is set, replaces `Accept-Language` with a single `en` or `ru` tag so
 * next-intl's middleware resolves exactly one of the supported locales (never a third language).
 * If `NEXT_LOCALE` is already `en` or `ru`, the request is unchanged (language switcher / prior choice).
 */
export function withStrictAcceptLanguage(request: NextRequest): NextRequest {
  const cookieLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
  if (cookieLocale === "en" || cookieLocale === "ru") {
    return request;
  }

  const headers = new Headers(request.headers);
  const preferred = getStrictLocaleFromAcceptLanguage(
    headers.get("accept-language"),
  );
  headers.set("accept-language", preferred);

  return new NextRequest(request.url, {headers});
}
