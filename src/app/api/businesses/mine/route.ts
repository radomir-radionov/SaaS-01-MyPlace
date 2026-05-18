import {
  CLAIMABLE_DEMO_SLUG,
  getDemoPageClaimStatus,
  listBusinessesOwnedByUser,
} from "@/domains/business/server/ownership";
import { requireSessionUser } from "@/app/api/_lib/business-access-auth";

export async function GET() {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;
    const [list, demoClaimStatus] = await Promise.all([
      listBusinessesOwnedByUser(session.userId),
      getDemoPageClaimStatus(session.userId),
    ]);
    return Response.json({
      businesses: list,
      demoPage: {
        slug: CLAIMABLE_DEMO_SLUG,
        claimStatus: demoClaimStatus,
      },
    });
  } catch {
    return Response.json({ error: "Failed to load businesses" }, { status: 500 });
  }
}
