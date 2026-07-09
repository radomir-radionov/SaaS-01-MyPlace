import { cookies } from "next/headers";

import { privacyConsentSchema } from "@/domains/auth/schemas";
import {
  PRIVACY_POLICY_VERSION,
  recordPrivacyConsent,
} from "@/domains/auth/server/privacy-consent";
import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { createClient } from "@/shared/lib/supabase/auth/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = privacyConsentSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  try {
    await recordPrivacyConsent(sessionUser.id, {
      version: PRIVACY_POLICY_VERSION,
      consentedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[privacy-consent] recordPrivacyConsent failed:", error);
    return Response.json(
      { error: "Failed to record privacy consent" },
      { status: 500 },
    );
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  await supabase.auth.getUser();

  return Response.json({ ok: true });
}
