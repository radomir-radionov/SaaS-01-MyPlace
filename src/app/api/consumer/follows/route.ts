import { NextRequest } from "next/server";
import { z } from "zod";

import { requireShopperRole } from "@/app/api/_lib/business-access-auth";
import {
  CONSUMER_SAVED_UNAVAILABLE,
  listUserFollowedSlugs,
  replaceUserFollowedSlugs,
} from "@/domains/business/server/consumer-saved";
import { consumerFollowSlugsBodySchema } from "@/domains/business/schemas/consumer-saved";
import { enforceConsumerSyncRateLimits } from "@/shared/lib/abuse/consumer-abuse-guards";

function unavailableResponse() {
  return Response.json(
    {
      error:
        "Saved follows are not available yet. Apply the user_consumer_saved database migration.",
      code: CONSUMER_SAVED_UNAVAILABLE,
    },
    { status: 503 },
  );
}

export async function GET(request: NextRequest) {
  try {
    const shopperCheck = await requireShopperRole();
    if (!shopperCheck.ok) return shopperCheck.response;

    const rateLimited = await enforceConsumerSyncRateLimits(
      request,
      shopperCheck.userId,
    );
    if (rateLimited) return rateLimited;

    const slugs = await listUserFollowedSlugs(shopperCheck.userId);
    return Response.json({ slugs });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === CONSUMER_SAVED_UNAVAILABLE
    ) {
      return unavailableResponse();
    }
    console.error("[api/consumer/follows] GET failed:", error);
    return Response.json({ error: "Failed to fetch follows" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const shopperCheck = await requireShopperRole();
    if (!shopperCheck.ok) return shopperCheck.response;

    const rateLimited = await enforceConsumerSyncRateLimits(
      request,
      shopperCheck.userId,
    );
    if (rateLimited) return rateLimited;

    const body = consumerFollowSlugsBodySchema.parse(await request.json());
    const slugs = await replaceUserFollowedSlugs(
      shopperCheck.userId,
      body.slugs,
    );
    return Response.json({ slugs });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid request", details: error.issues },
        { status: 400 },
      );
    }
    if (
      error instanceof Error &&
      error.message === CONSUMER_SAVED_UNAVAILABLE
    ) {
      return unavailableResponse();
    }
    console.error("[api/consumer/follows] PUT failed:", error);
    return Response.json({ error: "Failed to save follows" }, { status: 500 });
  }
}
