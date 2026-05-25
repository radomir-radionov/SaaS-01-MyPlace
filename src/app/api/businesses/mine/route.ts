import {
  CLAIMABLE_DEMO_SLUG,
  getDemoPageClaimStatus,
  listBusinessesOwnedByUser,
} from "@/domains/business/server/ownership";
import { isOwnerProTier } from "@/domains/auth/owner-subscription-limits";
import { getOrCreateUserProfile } from "@/domains/auth/server/user-profile";
import { enforceSingleActivePageForFreeTier } from "@/domains/business/server/page-active";
import { requireSessionUser } from "@/app/api/_lib/business-access-auth";
import { getOwnerSubscriptionForMine } from "@/app/api/_lib/owner-subscription-guards";

export async function GET() {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;
    const profile = await getOrCreateUserProfile(session.userId, "client");
    if (profile.role === "owner" && !isOwnerProTier(profile.subscriptionTier)) {
      await enforceSingleActivePageForFreeTier(session.userId);
    }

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
