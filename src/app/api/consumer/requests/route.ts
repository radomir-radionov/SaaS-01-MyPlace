import { NextRequest } from "next/server";
import { z } from "zod";

import { requireShopperRole } from "@/app/api/_lib/business-access-auth";
import {
  CONSUMER_SAVED_UNAVAILABLE,
  getUserActiveRequestKey,
  listUserRequestKeys,
  replaceUserRequestKeys,
} from "@/domains/business/server/consumer-saved";
import { consumerRequestKeysBodySchema } from "@/domains/business/schemas/consumer-saved";
import { enforceConsumerSyncRateLimits } from "@/shared/lib/abuse/consumer-abuse-guards";

function unavailableResponse() {
  return Response.json(
    {
      error:
        "Saved requests are not available yet. Apply the user_consumer_saved database migration.",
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

    const [keys, activeItemKey] = await Promise.all([
      listUserRequestKeys(shopperCheck.userId),
      getUserActiveRequestKey(shopperCheck.userId),
    ]);
    return Response.json({ keys, activeItemKey });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === CONSUMER_SAVED_UNAVAILABLE
    ) {
      return unavailableResponse();
    }
    console.error("[api/consumer/requests] GET failed:", error);
    return Response.json({ error: "Failed to fetch requests" }, { status: 500 });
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

    const body = consumerRequestKeysBodySchema.parse(await request.json());
    const payload = await replaceUserRequestKeys(
      shopperCheck.userId,
      body.keys,
      body.activeItemKey ?? null,
    );
    return Response.json(payload);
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
    console.error("[api/consumer/requests] PUT failed:", error);
    return Response.json({ error: "Failed to save requests" }, { status: 500 });
  }
}
