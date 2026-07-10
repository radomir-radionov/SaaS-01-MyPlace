import { supportMessageIdParamSchema } from "@/domains/marketing/schemas/support-messages";
import {
  getSupportMessageById,
  markSupportMessageRead,
} from "@/domains/marketing/server/support-messages";
import {
  mapSupportMessagesError,
  requirePlatformAdminSession,
} from "../_lib";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requirePlatformAdminSession();
  if (auth instanceof Response) return auth;

  const { id: rawId } = await context.params;
  const parsed = supportMessageIdParamSchema.safeParse({ id: rawId });
  if (!parsed.success) {
    return Response.json({ error: "Invalid message id" }, { status: 400 });
  }

  try {
    const message = await getSupportMessageById(parsed.data.id);
    if (!message) {
      return Response.json({ error: "Message not found" }, { status: 404 });
    }
    return Response.json({ message });
  } catch (error) {
    console.error("[marketing/support-messages/[id]]", error);
    return mapSupportMessagesError(error);
  }
}

export async function PATCH(_request: Request, context: RouteContext) {
  const auth = await requirePlatformAdminSession();
  if (auth instanceof Response) return auth;

  const { id: rawId } = await context.params;
  const parsed = supportMessageIdParamSchema.safeParse({ id: rawId });
  if (!parsed.success) {
    return Response.json({ error: "Invalid message id" }, { status: 400 });
  }

  try {
    const message = await markSupportMessageRead(parsed.data.id);
    if (!message) {
      return Response.json({ error: "Message not found" }, { status: 404 });
    }
    return Response.json({ message });
  } catch (error) {
    console.error("[marketing/support-messages/[id] PATCH]", error);
    return mapSupportMessagesError(error);
  }
}
