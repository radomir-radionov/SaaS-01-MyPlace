import { cookies } from "next/headers";

import { signInGoogleSchema } from "@/domains/auth/schemas";
import {
  PRIVACY_CONSENT_COOKIE_MAX_AGE_SECONDS,
  PRIVACY_CONSENT_PENDING_COOKIE,
  serializePendingPrivacyConsent,
} from "@/domains/auth/server/privacy-consent";
import { PRIVACY_POLICY_VERSION } from "@/domains/marketing/lib/legal";
import { sanitizeNextPath, withLocalePrefix } from "@/shared/i18n/auth-paths";
import { createClient } from "@/shared/lib/supabase/auth/server";

export const runtime = "nodejs";

function requestOrigin(request: Request): string {
  const origin = request.headers.get("origin");
  if (origin) return origin;
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = signInGoogleSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 },
      );
    }

    const { locale, next, acceptedPrivacyPolicy, acceptedTermsOfService } =
      parsed.data;
    const origin = requestOrigin(request);
    const redirectUrl = new URL(
      withLocalePrefix(locale, "/auth/callback"),
      origin,
    );
    const safeNext = next ? sanitizeNextPath(next, locale) : null;
    if (safeNext) {
      redirectUrl.searchParams.set("next", safeNext);
    }
    const redirectTo = redirectUrl.toString();

    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        queryParams: { prompt: "select_account" },
      },
    });

    if (error || !data.url) {
      return Response.json(
        { error: error?.message || "Could not start Google sign-in" },
        { status: 400 },
      );
    }

    if (acceptedPrivacyPolicy) {
      if (!acceptedTermsOfService) {
        return Response.json(
          { error: "Terms of service acceptance is required" },
          { status: 400 },
        );
      }

      cookieStore.set(
        PRIVACY_CONSENT_PENDING_COOKIE,
        serializePendingPrivacyConsent({
          version: PRIVACY_POLICY_VERSION,
          consentedAt: new Date().toISOString(),
        }),
        {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: PRIVACY_CONSENT_COOKIE_MAX_AGE_SECONDS,
        },
      );
    }

    return Response.json({ url: data.url });
  } catch {
    return Response.json({ error: "Failed to start Google sign-in" }, { status: 500 });
  }
}
