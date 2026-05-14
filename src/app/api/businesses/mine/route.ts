import { listMyBusinesses } from "@/domains/business/server/membership";
import { requireSessionUser } from "@/app/api/_lib/business-member-auth";

export async function GET() {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;
    const list = await listMyBusinesses(session.userId);
    return Response.json({ businesses: list });
  } catch {
    return Response.json({ error: "Failed to load businesses" }, { status: 500 });
  }
}
