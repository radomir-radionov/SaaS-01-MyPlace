import { NextRequest } from "next/server";
import { z } from "zod";

import { requireShopperRole } from "@/app/api/_lib/business-access-auth";
import {
  CONSUMER_SAVED_UNAVAILABLE,
  listUserFavoriteKeys,
  replaceUserFavoriteKeys,
} from "@/domains/business/server/consumer-saved";
import { consumerFavoriteKeysBodySchema } from "@/domains/business/schemas/consumer-saved";
import { enforceConsumerSyncRateLimits } from "@/shared/lib/abuse/consumer-abuse-guards";

function unavailableResponse() {
  return Response.json(
    {
      error:
        "Saved favorites are not available yet. Apply the user_consumer_saved database migration.",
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

    const keys = await listUserFavoriteKeys(shopperCheck.userId);
    return Response.json({ keys });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === CONSUMER_SAVED_UNAVAILABLE
    ) {
      return unavailableResponse();
    }
    console.error("[api/consumer/favorites] GET failed:", error);
    return Response.json({ error: "Failed to fetch favorites" }, { status: 500 });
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

    const body = consumerFavoriteKeysBodySchema.parse(await request.json());
    const keys = await replaceUserFavoriteKeys(shopperCheck.userId, body.keys);
    return Response.json({ keys });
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
    console.error("[api/consumer/favorites] PUT failed:", error);
    return Response.json({ error: "Failed to save favorites" }, { status: 500 });
  }
}
