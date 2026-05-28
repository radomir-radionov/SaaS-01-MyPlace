import { requireShopperRole } from "@/app/api/_lib/business-access-auth";
import { getBusinessById } from "@/domains/business/server";
import {
  BUSINESS_FOLLOWS_UNAVAILABLE,
  followBusinessByFingerprint,
  getBusinessFollowersCount,
  getRequestFingerprint,
  unfollowBusinessByFingerprint,
} from "@/domains/business/server/follows";

function followsUnavailableResponse() {
  return Response.json(
    {
      error:
        "Follower counts are not available yet. Apply the business_follows database migration.",
      code: BUSINESS_FOLLOWS_UNAVAILABLE,
    },
    { status: 503 },
  );
}

type RouteContext = { params: Promise<{ id: string }> };

async function parseBusinessId(context: RouteContext): Promise<
  | { ok: true; businessId: number }
  | { ok: false; response: Response }
> {
  const { id } = await context.params;
  const businessId = parseInt(id, 10);
  if (!Number.isFinite(businessId) || businessId < 1) {
    return {
      ok: false,
      response: Response.json({ error: "Invalid business id" }, { status: 400 }),
    };
  }
  return { ok: true, businessId };
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const parsed = await parseBusinessId(context);
    if (!parsed.ok) return parsed.response;

    const business = await getBusinessById(parsed.businessId);
    if (!business) {
      return Response.json({ error: "Business not found" }, { status: 404 });
    }

    const count = await getBusinessFollowersCount(parsed.businessId);
    return Response.json({ count });
  } catch (error) {
    console.error("[api/businesses/[id]/followers] GET failed:", error);
    return Response.json(
      { error: "Failed to fetch followers count" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const shopperCheck = await requireShopperRole();
    if (!shopperCheck.ok) return shopperCheck.response;

    const parsed = await parseBusinessId(context);
    if (!parsed.ok) return parsed.response;

    const business = await getBusinessById(parsed.businessId);
    if (!business) {
      return Response.json({ error: "Business not found" }, { status: 404 });
    }

    await followBusinessByFingerprint(
      parsed.businessId,
      getRequestFingerprint(request),
    );
    const count = await getBusinessFollowersCount(parsed.businessId);
    return Response.json({ count });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === BUSINESS_FOLLOWS_UNAVAILABLE
    ) {
      return followsUnavailableResponse();
    }
    console.error("[api/businesses/[id]/followers] POST failed:", error);
    return Response.json(
      { error: "Failed to follow business" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const shopperCheck = await requireShopperRole();
    if (!shopperCheck.ok) return shopperCheck.response;

    const parsed = await parseBusinessId(context);
    if (!parsed.ok) return parsed.response;

    const business = await getBusinessById(parsed.businessId);
    if (!business) {
      return Response.json({ error: "Business not found" }, { status: 404 });
    }

    await unfollowBusinessByFingerprint(
      parsed.businessId,
      getRequestFingerprint(request),
    );
    const count = await getBusinessFollowersCount(parsed.businessId);
    return Response.json({ count });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === BUSINESS_FOLLOWS_UNAVAILABLE
    ) {
      return followsUnavailableResponse();
    }
    console.error("[api/businesses/[id]/followers] DELETE failed:", error);
    return Response.json(
      { error: "Failed to unfollow business" },
      { status: 500 },
    );
  }
}
