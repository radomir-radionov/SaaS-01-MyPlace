import {
  CLAIMABLE_DEMO_SLUG,
  getDemoPageClaimStatus,
  listBusinessesOwnedByUser,
} from "@/domains/business/server/ownership";
import { requireSessionUser } from "@/app/api/_lib/business-access-auth";
import { getOwnerPageLimitsForUser } from "@/app/api/_lib/owner-page-limit";
import {
  getOrCreateUserProfile,
  readRoleFromUserMetadata,
} from "@/domains/auth/server/user-profile";
import { getSessionUser } from "@/domains/auth/server/get-session-user";

export async function GET() {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;

    const [list, demoClaimStatus, sessionUser] = await Promise.all([
      listBusinessesOwnedByUser(session.userId),
      getDemoPageClaimStatus(session.userId),
      getSessionUser(),
    ]);
    const fromMeta =
      sessionUser?.id === session.userId
        ? readRoleFromUserMetadata(sessionUser.user_metadata)
        : null;
    const profile = await getOrCreateUserProfile(
      session.userId,
      fromMeta ?? "client",
    );
    const pageLimits = await getOwnerPageLimitsForUser(
      session.userId,
      profile.role,
    );
    return Response.json({
      businesses: list,
      demoPage: {
        slug: CLAIMABLE_DEMO_SLUG,
        claimStatus: demoClaimStatus,
      },
      pageLimits,
    });
  } catch {
    return Response.json({ error: "Failed to load businesses" }, { status: 500 });
  }
}
