import { requireSessionUser } from "@/app/api/_lib/business-access-auth";
import {
  CONVERSATION_NOT_FOUND_ERROR,
  MESSAGING_UNAVAILABLE_ERROR,
  NOT_CONVERSATION_PARTICIPANT_ERROR,
} from "@/domains/chat/schemas";
import { markConversationReadToLatest } from "@/domains/chat/server";

type RouteContext = { params: Promise<{ id: string }> };

function mapChatError(error: unknown): Response | null {
  if (!(error instanceof Error)) return null;
  switch (error.message) {
    case CONVERSATION_NOT_FOUND_ERROR:
      return Response.json({ error: "Conversation not found" }, { status: 404 });
    case NOT_CONVERSATION_PARTICIPANT_ERROR:
      return Response.json({ error: "Forbidden" }, { status: 403 });
    case MESSAGING_UNAVAILABLE_ERROR:
      return Response.json(
        {
          error: "Messaging is not available right now.",
          code: MESSAGING_UNAVAILABLE_ERROR,
        },
        { status: 503 },
      );
    default:
      return null;
  }
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;

    const { id } = await context.params;
    await markConversationReadToLatest(id, session.userId);
    return Response.json({ ok: true });
  } catch (error) {
    const mapped = mapChatError(error);
    if (mapped) return mapped;
    return Response.json({ error: "Failed to mark conversation read" }, { status: 500 });
  }
}
