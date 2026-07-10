import { getSessionUser } from "@/domains/auth/server/get-session-user";
import {
  parseSupportContactRequest,
  submitSupportContact,
} from "@/domains/marketing/server/support-contact-submit";
import { enforceContactAbuseGuards } from "@/shared/lib/abuse/contact-abuse-guards";

export const runtime = "nodejs";

function requireAccountEmail(
  sessionUser: Awaited<ReturnType<typeof getSessionUser>>,
) {
  const email = sessionUser?.email?.trim();
  if (!email) return null;
  return email;
}

export async function POST(request: Request) {
  const sessionUser = await getSessionUser();
  const accountEmail = requireAccountEmail(sessionUser);

  if (!sessionUser || !accountEmail) {
    return Response.json(
      { error: "Sign in to send a message." },
      { status: 401 },
    );
  }

  const parsed = await parseSupportContactRequest(request);
  if (parsed instanceof Response) return parsed;

  const abuseResponse = await enforceContactAbuseGuards(
    request,
    parsed.fields.turnstileToken,
  );
  if (abuseResponse) return abuseResponse;

  return submitSupportContact({
    fields: { ...parsed.fields, email: accountEmail },
    files: parsed.files,
    userId: sessionUser.id,
  });
}
