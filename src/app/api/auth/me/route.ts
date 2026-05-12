import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { toPublicUser } from "@/domains/auth/server/public-user";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }
  return Response.json({ user: toPublicUser(user) });
}
