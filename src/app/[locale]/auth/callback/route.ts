import { cookies } from "next/headers";
import { hasLocale } from "next-intl";
import { NextResponse } from "next/server";

import { routing } from "@/shared/i18n/routing";
import { createClient } from "@/utils/supabase/server";

/**
 * Legacy `/auth/callback` entry: OAuth PKCE exchange runs in middleware.
 * This route only routes users to dashboard or sign-in based on session.
 */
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

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
  }

  return NextResponse.redirect(new URL(`/${locale}/sign-in`, request.url));
}
