import { NOT_CONVERSATION_PARTICIPANT_ERROR } from "@/domains/chat/schemas";
import {
  PROFILE_BANNED_CODE,
  assertProfileNotBanned,
} from "@/app/api/_lib/business-access-auth";
import { getSessionUser } from "@/domains/auth/server/get-session-user";
import {
  ALREADY_REPORTED_ERROR,
  CANNOT_REPORT_SELF_ERROR,
  PRODUCT_NOT_FOUND_ERROR,
  SERVICE_NOT_FOUND_ERROR,
  contentReportBodySchema,
} from "@/domains/marketing/schemas/report";
import {
  CONTENT_REPORTS_UNAVAILABLE_ERROR,
  formatContentReportMessage,
  recordContentReportAndMaybeAct,
  resolveContentReportContext,
} from "@/domains/marketing/server/content-reports";
import { insertSupportMessage } from "@/domains/marketing/server/support-messages";
import { sendContentReportNotification } from "@/domains/marketing/server/support-contact-notify";
import { enforceContentReportRateLimits } from "@/shared/lib/abuse/content-abuse-guards";

export const runtime = "nodejs";

function requestOrigin(request: Request): string {
  const origin = request.headers.get("origin");
  if (origin) return origin;
  return new URL(request.url).origin;
}

function mapReportError(error: unknown): Response | null {
  if (!(error instanceof Error)) return null;
  switch (error.message) {
    case "Message not found":
    case "Business not found":
    case PRODUCT_NOT_FOUND_ERROR:
    case SERVICE_NOT_FOUND_ERROR:
      return Response.json({ error: error.message }, { status: 404 });
    case "Conversation not found":
      return Response.json({ error: "Conversation not found" }, { status: 404 });
    case "Forbidden":
    case CANNOT_REPORT_SELF_ERROR:
      return Response.json({ error: "Forbidden" }, { status: 403 });
    case ALREADY_REPORTED_ERROR:
      return Response.json(
        { error: "You already reported this content." },
        { status: 409 },
      );
    case "support_messages table is not available":
    case CONTENT_REPORTS_UNAVAILABLE_ERROR:
      return Response.json(
        { error: "Reporting is not available right now." },
        { status: 503 },
      );
    case NOT_CONVERSATION_PARTICIPANT_ERROR:
      return Response.json({ error: "Forbidden" }, { status: 403 });
    default:
      return null;
  }
}

export async function POST(request: Request) {
  const sessionUser = await getSessionUser();
  const email = sessionUser?.email?.trim();
  if (!sessionUser || !email) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ban = await assertProfileNotBanned(sessionUser.id);
  if (!ban.ok) {
    const body = (await ban.response.json()) as {
      error?: string;
      code?: string;
    };
    return Response.json(
      {
        error: body.error ?? "Your account is banned.",
        code: body.code ?? PROFILE_BANNED_CODE,
      },
      { status: 403 },
    );
  }

  const rateLimited = await enforceContentReportRateLimits(
    request,
    sessionUser.id,
  );
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = contentReportBodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  try {
    const reportContext = await resolveContentReportContext(
      parsed.data,
      sessionUser.id,
      requestOrigin(request),
    );

    await recordContentReportAndMaybeAct({
      reporterUserId: sessionUser.id,
      context: reportContext,
    });

    const message = formatContentReportMessage(reportContext, email);
    const { id } = await insertSupportMessage({
      email,
      message,
      locale: parsed.data.locale,
      userId: sessionUser.id,
      category: "report",
      reportContext,
    });

    try {
      await sendContentReportNotification({
        messageId: id,
        fromEmail: email,
        message,
        locale: parsed.data.locale,
      });
    } catch (notifyError) {
      console.error("[marketing/report] email notification failed:", notifyError);
    }

    return Response.json({ ok: true, id });
  } catch (error) {
    const mapped = mapReportError(error);
    if (mapped) return mapped;
    console.error("[marketing/report] failed:", error);
    return Response.json({ error: "Failed to submit report" }, { status: 500 });
  }
}
