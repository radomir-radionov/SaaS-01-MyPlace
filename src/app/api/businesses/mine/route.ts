import {
  CLAIMABLE_DEMO_SLUG,
  getDemoPageClaimStatus,
  listBusinessesOwnedByUser,
} from "@/domains/business/server/ownership";
import { requireSessionUser } from "@/app/api/_lib/business-access-auth";
import { getOwnerSubscriptionForMine } from "@/app/api/_lib/owner-subscription-guards";

export async function GET() {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;
    const [list, demoClaimStatus, subscription] = await Promise.all([
      listBusinessesOwnedByUser(session.userId),
      getDemoPageClaimStatus(session.userId),
      getOwnerSubscriptionForMine(session.userId),
    ]);
    return Response.json({
      businesses: list,
      demoPage: {
        slug: CLAIMABLE_DEMO_SLUG,
        claimStatus: demoClaimStatus,
      },
      subscription,
    });
  } catch {
    return Response.json({ error: "Failed to load businesses" }, { status: 500 });
  }
}
