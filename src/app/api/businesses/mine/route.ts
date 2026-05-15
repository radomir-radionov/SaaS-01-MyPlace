import { listBusinessesOwnedByUser } from "@/domains/business/server/ownership";
import { requireSessionUser } from "@/app/api/_lib/business-access-auth";

export async function GET() {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;
    const list = await listBusinessesOwnedByUser(session.userId);
    return Response.json({ businesses: list });
  } catch {
    return Response.json({ error: "Failed to load businesses" }, { status: 500 });
  }
}
