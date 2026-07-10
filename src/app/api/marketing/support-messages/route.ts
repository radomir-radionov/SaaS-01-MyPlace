import { supportMessagesListQuerySchema } from "@/domains/marketing/schemas/support-messages";
import { listSupportMessages } from "@/domains/marketing/server/support-messages";
import {
  mapSupportMessagesError,
  requirePlatformAdminSession,
} from "./_lib";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await requirePlatformAdminSession();
  if (auth instanceof Response) return auth;

  const url = new URL(request.url);
  const parsed = supportMessagesListQuerySchema.safeParse({
    limit: url.searchParams.get("limit") ?? undefined,
    category: url.searchParams.get("category") ?? undefined,
    unreadOnly: url.searchParams.get("unreadOnly") ?? undefined,
  });

  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  try {
    const messages = await listSupportMessages(parsed.data);
    return Response.json({ messages });
  } catch (error) {
    console.error("[marketing/support-messages]", error);
    return mapSupportMessagesError(error);
  }
}
