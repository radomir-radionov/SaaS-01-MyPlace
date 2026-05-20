import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { supportContactBodySchema } from "@/domains/marketing/schemas/contact";
import { insertSupportMessage } from "@/domains/marketing/server/support-messages";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = supportContactBodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const sessionUser = await getSessionUser();

  try {
    const { id } = await insertSupportMessage({
      ...parsed.data,
      userId: sessionUser?.id ?? null,
    });
    return Response.json({ ok: true, id });
  } catch (err) {
    console.error("[marketing/contact]", err);
    const message =
      err instanceof Error ? err.message : "Failed to submit message";
    const isSchema =
      message.includes("support_messages") ||
      message.includes("does not exist");
    return Response.json(
      {
        error: isSchema
          ? "Contact form is not available yet. Please try again later."
          : "Failed to submit message",
      },
      { status: isSchema ? 503 : 500 },
    );
  }
}
