import { resolvePublicSessionUser } from "@/domains/auth/server/resolve-public-session-user";
import {
  getPrivacyConsent,
  userNeedsPrivacyConsent,
} from "@/domains/auth/server/privacy-consent";

export const runtime = "nodejs";

export async function GET() {
  const user = await resolvePublicSessionUser();

  if (!user) {
    return Response.json({ user: null, needsPrivacyConsent: false });
  }

  let needsPrivacyConsent = false;
  try {
    const consent = await getPrivacyConsent(user.id);
    needsPrivacyConsent = userNeedsPrivacyConsent(consent);
  } catch (error) {
    console.error("[auth/me] getPrivacyConsent failed:", error);
    needsPrivacyConsent = true;
  }

  return Response.json({ user, needsPrivacyConsent });
}
