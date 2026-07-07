import { cookies } from "next/headers";

import { signUpSchema } from "@/domains/auth/schemas";
import { accountKindToUserRole } from "@/domains/auth/schemas/user-profile";
import { USER_METADATA_DISPLAY_NAME } from "@/domains/auth/profile-metadata-keys";
import {
  PRIVACY_POLICY_VERSION,
  recordPrivacyConsent,
} from "@/domains/auth/server/privacy-consent";
import { ACCOUNT_KIND_USER_METADATA_KEY } from "@/domains/auth/server/user-profile-keys";
import { upsertUserProfile } from "@/domains/auth/server/user-profile";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";
import { createClient } from "@/shared/lib/supabase/auth/server";

export const runtime = "nodejs";

function requestOrigin(request: Request): string {
  const origin = request.headers.get("origin");
  if (origin) return origin;
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = signUpSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const { name, email, password, locale } = parsed.data;
  const origin = requestOrigin(request);
  const emailRedirectTo = new URL(
    withLocalePrefix(locale, "/"),
    origin,
  ).toString();

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const userMetadata: Record<string, string> = {
    [USER_METADATA_DISPLAY_NAME]: name,
    [ACCOUNT_KIND_USER_METADATA_KEY]: parsed.data.accountKind,
  };

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo,
      data: userMetadata,
    },
  });

  if (error) {
    return Response.json(
      { error: error.message || "Sign-up failed" },
      { status: 400 },
    );
  }

  if (data.user) {
    const role = accountKindToUserRole(parsed.data.accountKind);
    try {
      await upsertUserProfile(data.user.id, role);
      await recordPrivacyConsent(data.user.id, {
        version: PRIVACY_POLICY_VERSION,
        consentedAt: new Date().toISOString(),
      });
    } catch (profileError) {
      console.error("[sign-up] Failed to create profile:", profileError);
    }
  }

  return Response.json({ ok: true, hasSession: Boolean(data.session) });
}
