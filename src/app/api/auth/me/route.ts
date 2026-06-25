import { resolvePublicSessionUser } from "@/domains/auth/server/resolve-public-session-user";

export const runtime = "nodejs";

export async function GET() {
  const user = await resolvePublicSessionUser();
  return Response.json({ user });
}
