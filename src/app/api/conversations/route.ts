import { NextRequest } from "next/server";
import { z } from "zod";
import {
  requireSessionUser,
  requireShopperRole,
} from "@/app/api/_lib/business-access-auth";
import { isBusinessOwnedByUser } from "@/domains/business/server/ownership";
import {
  CANNOT_MESSAGE_OWN_BUSINESS_ERROR,
  createConversationBodySchema,
  MESSAGING_UNAVAILABLE_ERROR,
  NO_BUSINESS_OWNER_ERROR,
} from "@/domains/chat/schemas";
import {
  getOrCreateConversation,
  listConversationsForUser,
} from "@/domains/chat/server";

function mapChatError(error: unknown): Response | null {
  if (!(error instanceof Error)) return null;
  switch (error.message) {
    case NO_BUSINESS_OWNER_ERROR:
      return Response.json(
        {
          status: "no-owner",
          error: "This business is not ready to receive messages yet.",
          code: NO_BUSINESS_OWNER_ERROR,
        },
      );
    case MESSAGING_UNAVAILABLE_ERROR:
      return Response.json(
        {
          error: "Messaging is not available right now.",
          code: MESSAGING_UNAVAILABLE_ERROR,
        },
        { status: 503 },
      );
    case "Business not found":
      return Response.json({ error: "Business not found" }, { status: 404 });
    case CANNOT_MESSAGE_OWN_BUSINESS_ERROR:
      return Response.json(
        {
          error: "You cannot start a client thread with your own business.",
          code: CANNOT_MESSAGE_OWN_BUSINESS_ERROR,
        },
        { status: 403 },
      );
    default:
      return null;
  }
}

export async function GET() {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;

    const conversations = await listConversationsForUser(session.userId);
    return Response.json(conversations);
  } catch (error) {
    const mapped = mapChatError(error);
    if (mapped) return mapped;
    return Response.json({ error: "Failed to list conversations" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const shopperCheck = await requireShopperRole();
    if (!shopperCheck.ok) return shopperCheck.response;

    const body = await request.json();
    const { businessId, requestedItem } = createConversationBodySchema.parse(body);

    if (await isBusinessOwnedByUser(businessId, shopperCheck.userId)) {
      throw new Error(CANNOT_MESSAGE_OWN_BUSINESS_ERROR);
    }

    const conversation = await getOrCreateConversation(
      businessId,
      shopperCheck.userId,
      requestedItem,
    );
    return Response.json(conversation);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid request", details: error.issues },
        { status: 400 },
      );
    }
    const mapped = mapChatError(error);
    if (mapped) return mapped;
    return Response.json(
      { error: "Failed to create conversation" },
      { status: 500 },
    );
  }
}
