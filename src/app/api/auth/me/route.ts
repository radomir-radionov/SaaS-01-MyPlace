import { resolvePublicSessionUser } from "@/domains/auth/server/resolve-public-session-user";
import {
  getPrivacyConsent,
  userNeedsPrivacyConsent,
} from "@/domains/auth/server/privacy-consent";
import { getSessionUser } from "@/domains/auth/server/get-session-user";

export const runtime = "nodejs";

export async function GET() {
  const sessionUser = await getSessionUser();
  const user = await resolvePublicSessionUser();

  if (!sessionUser || !user) {
    return Response.json({ user: null, needsPrivacyConsent: false });
  }

  let needsPrivacyConsent = false;
  try {
    const consent = await getPrivacyConsent(sessionUser.id);
    needsPrivacyConsent = userNeedsPrivacyConsent(consent);
  } catch (error) {
    console.error("[auth/me] getPrivacyConsent failed:", error);
    needsPrivacyConsent = true;
  }

  return Response.json({ user, needsPrivacyConsent });
}
