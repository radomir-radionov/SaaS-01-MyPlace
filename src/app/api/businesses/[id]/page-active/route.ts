import { NextResponse } from "next/server";

import { getOrCreateUserProfile } from "@/domains/auth/server/user-profile";
import { activateOwnerPage } from "@/domains/business/server/page-active";
import {
  requireBusinessAccess,
  requireSessionUser,
} from "@/app/api/_lib/business-access-auth";
import { revalidateBusinessPublicPagesById } from "@/shared/lib/revalidation/public-catalog";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;

    const { id } = await context.params;
    const businessId = parseInt(id, 10);
    if (Number.isNaN(businessId)) {
      return Response.json({ error: "Invalid business ID" }, { status: 400 });
    }

    const authz = await requireBusinessAccess(businessId, "delete_business");
    if (!authz.ok) return authz.response;
    if (authz.role !== "owner") {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const profile = await getOrCreateUserProfile(session.userId, "owner");
    const result = await activateOwnerPage(
      businessId,
      session.userId,
      profile.subscriptionTier,
    );

    if (!result.ok) {
      if (result.reason === "plan_allows_one") {
        return NextResponse.json(
          {
            error: "Active page limit reached for your plan",
            code: "OWNER_LIMIT_BUSINESSES",
          },
          { status: 403 },
        );
      }
      return Response.json({ error: "Page not found" }, { status: 404 });
    }

    await revalidateBusinessPublicPagesById(businessId, { includeHome: true });

    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "Failed to activate page" }, { status: 500 });
  }
}
