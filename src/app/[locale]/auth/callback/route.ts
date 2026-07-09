import { cookies } from "next/headers";
import { hasLocale } from "next-intl";
import { NextResponse } from "next/server";

import {
  getPrivacyConsent,
  isRecentlyCreatedAuthUser,
  parsePendingPrivacyConsent,
  PRIVACY_CONSENT_PENDING_COOKIE,
  recordPrivacyConsent,
} from "@/domains/auth/server/privacy-consent";
import { syncOAuthDisplayNameIfMissing } from "@/domains/auth/server/profile-metadata";
import { getOrCreateUserProfile } from "@/domains/auth/server/user-profile";
import { sanitizeNextPath, withLocalePrefix } from "@/shared/i18n/auth-paths";
import { routing } from "@/shared/i18n/routing";
import { createClient } from "@/shared/lib/supabase/auth/server";

/**
 * OAuth/PKCE callback: exchanges the `code` for a session and redirects to the
 * post-sign-in destination. The middleware deliberately leaves the exchange to
 * this handler so it happens exactly once (single-use code) with full error
 * visibility.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ locale: string }> },
) {
  const { locale } = await context.params;
  const url = new URL(request.url);
  const origin = url.origin;

  if (!hasLocale(routing.locales, locale)) {
    return NextResponse.redirect(
      new URL(withLocalePrefix(routing.defaultLocale, "/sign-in"), origin),
    );
  }

  const code = url.searchParams.get("code");
  const oauthError = url.searchParams.get("error");

  if (oauthError) {
    return NextResponse.redirect(
      new URL(`${withLocalePrefix(locale, "/sign-in")}?error=auth`, origin),
    );
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("[auth/callback] exchangeCodeForSession failed:", error.message);
      return NextResponse.redirect(
        new URL(`${withLocalePrefix(locale, "/sign-in")}?error=auth`, origin),
      );
    }
  } else {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.redirect(
        new URL(withLocalePrefix(locale, "/sign-in"), origin),
      );
    }
  }

  const {
    data: { user: sessionUser },
  } = await supabase.auth.getUser();

  if (sessionUser) {
    try {
      await syncOAuthDisplayNameIfMissing(supabase, sessionUser);
    } catch (syncError) {
      console.error("[auth/callback] syncOAuthDisplayNameIfMissing failed:", syncError);
    }

    const pendingConsentRaw = cookieStore.get(PRIVACY_CONSENT_PENDING_COOKIE)?.value;
    const pendingConsent = parsePendingPrivacyConsent(pendingConsentRaw);
    if (pendingConsentRaw) {
      cookieStore.delete(PRIVACY_CONSENT_PENDING_COOKIE);
    }

    try {
      const profile = await getOrCreateUserProfile(sessionUser.id);
      if (profile.status === "banned") {
        await supabase.auth.signOut();
        return NextResponse.redirect(
          new URL(
            `${withLocalePrefix(locale, "/sign-in")}?error=banned`,
            origin,
          ),
        );
      }

      const existingConsent = await getPrivacyConsent(sessionUser.id);

      if (pendingConsent && !existingConsent) {
        await recordPrivacyConsent(sessionUser.id, pendingConsent);
      } else if (
        !existingConsent &&
        isRecentlyCreatedAuthUser(sessionUser.created_at)
      ) {
        return NextResponse.redirect(
          new URL(
            `${withLocalePrefix(locale, "/privacy")}?consent=required`,
            origin,
          ),
        );
      }
    } catch (consentError) {
      console.error("[auth/callback] privacy consent handling failed:", consentError);
    }
  }

  const nextParam = url.searchParams.get("next");
  const safeNext = nextParam ? sanitizeNextPath(nextParam, locale) : null;
  const destination = safeNext ?? withLocalePrefix(locale, "/");

  return NextResponse.redirect(new URL(destination, origin));
}
