import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { toPublicUser } from "@/domains/auth/server/public-user";
import {
  getOrCreateUserProfile,
  readRoleFromUserMetadata,
} from "@/domains/auth/server/user-profile";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ user: null });
  }
  const fallbackRole =
    readRoleFromUserMetadata(user.user_metadata) ?? "client";
  const profile = await getOrCreateUserProfile(user.id, fallbackRole);
  return Response.json({ user: toPublicUser(user, profile) });
}
