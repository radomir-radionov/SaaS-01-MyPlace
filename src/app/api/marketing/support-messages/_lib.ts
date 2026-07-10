import type { User } from "@supabase/supabase-js";

import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { isPlatformAdminUser } from "@/domains/auth/server/platform-admin";

/**
 * Requires a signed-in platform admin (`app_metadata.platform_admin`).
 * Returns the session user, or a 401/403 Response.
 */
export async function requirePlatformAdminSession(): Promise<
  User | Response
> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isPlatformAdminUser(sessionUser)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  return sessionUser;
}

export function supportMessagesUnavailableResponse(): Response {
  return Response.json(
    { error: "Support inbox is not available right now." },
    { status: 503 },
  );
}

export function mapSupportMessagesError(error: unknown): Response {
  if (!(error instanceof Error)) {
    return Response.json({ error: "Request failed" }, { status: 500 });
  }
  if (
    error.message.includes("support_messages") ||
    error.message.includes("does not exist")
  ) {
    return supportMessagesUnavailableResponse();
  }
  return Response.json(
    { error: error.message || "Request failed" },
    { status: 500 },
  );
}
