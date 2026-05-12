import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient as createSupabaseServerClient } from "@/utils/supabase/server";
import { routing } from "@/shared/i18n/routing";
import { hasLocale } from "next-intl";

function postAuthRedirectPath(locale: string, nextParam: string | null): string {
  if (
    !nextParam ||
    !nextParam.startsWith("/") ||
    nextParam.startsWith("//") ||
    nextParam.includes("://")
  ) {
    return `/${locale}/dashboard`;
  }
  if (nextParam.startsWith(`/${locale}/`)) {
    return nextParam;
  }
  return `/${locale}${nextParam.startsWith("/") ? nextParam : `/${nextParam}`}`;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ locale: string }> },
) {
  const { locale } = await context.params;
  if (!hasLocale(routing.locales, locale)) {
    return NextResponse.redirect(
      new URL(`/${routing.defaultLocale}/sign-in`, request.url),
    );
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next");
  const origin = url.origin;

  if (!code) {
    return NextResponse.redirect(
      new URL(`/${locale}/sign-in?error=auth`, request.url),
    );
  }

  const cookieStore = await cookies();
  const supabase = createSupabaseServerClient(cookieStore);
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      new URL(`/${locale}/sign-in?error=auth`, request.url),
    );
  }

  const path = postAuthRedirectPath(locale, next);
  return NextResponse.redirect(new URL(path, origin));
}
