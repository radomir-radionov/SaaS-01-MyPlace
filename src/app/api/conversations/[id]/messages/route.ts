import { NextRequest } from "next/server";
import { z } from "zod";
import {
  assertProfileNotBanned,
  requireSessionUser,
} from "@/app/api/_lib/business-access-auth";
import {
  CONVERSATION_NOT_FOUND_ERROR,
  IMAGE_TOO_LARGE_ERROR,
  INVALID_IMAGE_TYPE_ERROR,
  INVALID_MESSAGE_CONTENT_ERROR,
  MESSAGING_UNAVAILABLE_ERROR,
  NOT_CONVERSATION_PARTICIPANT_ERROR,
  sendMessageBodySchema,
} from "@/domains/chat/schemas";
import { listMessages, sendMessage } from "@/domains/chat/server";
import { MAX_CONVERSATION_IMAGE_BYTES } from "@/domains/chat/image-constants";
import { assertImageAllowed } from "@/shared/lib/moderation/assert-image";
import {
  assertTextAllowed,
  contentModerationErrorResponse,
} from "@/shared/lib/moderation";
import { enforceImageUploadRateLimits } from "@/shared/lib/abuse/content-abuse-guards";
import {
  INVALID_IMAGE_BYTES_ERROR,
  assertSafeImageBuffer,
} from "@/shared/lib/uploads/image-bytes";

export const runtime = "nodejs";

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
    case INVALID_MESSAGE_CONTENT_ERROR:
      return Response.json(
        { error: "Message must include text or an image." },
        { status: 400 },
      );
    case INVALID_IMAGE_TYPE_ERROR:
    case INVALID_IMAGE_BYTES_ERROR:
      return Response.json(
        { error: "Only JPEG, PNG, or WebP images are allowed." },
        { status: 400 },
      );
    case IMAGE_TOO_LARGE_ERROR:
      return Response.json(
        { error: "Image must be 5 MB or smaller." },
        { status: 400 },
      );
    default:
      return null;
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;

    const { id } = await context.params;
    const limitRaw = parseInt(
      request.nextUrl.searchParams.get("limit") ?? "50",
      10,
    );
    const limit = Math.min(Math.max(Number.isNaN(limitRaw) ? 50 : limitRaw, 1), 100);
    const beforeRaw = request.nextUrl.searchParams.get("before");
    const beforeId =
      beforeRaw != null ? parseInt(beforeRaw, 10) : undefined;
    const beforeIdValid =
      beforeId != null && !Number.isNaN(beforeId) ? beforeId : undefined;

    const payload = await listMessages(id, session.userId, {
      limit,
      beforeId: beforeIdValid,
    });
    return Response.json(payload);
  } catch (error) {
    const mapped = mapChatError(error);
    if (mapped) return mapped;
    return Response.json({ error: "Failed to fetch messages" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await requireSessionUser();
    if (!session.ok) return session.response;
    const ban = await assertProfileNotBanned(session.userId);
    if (!ban.ok) return ban.response;

    const { id } = await context.params;
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        return Response.json(
          { error: "Expected multipart form data" },
          { status: 400 },
        );
      }

      const bodyField = formData.get("body");
      const body =
        typeof bodyField === "string" ? bodyField.trim().slice(0, 2000) : "";

      const fileField = formData.get("file");
      let image: { buffer: Buffer; mime: string; size: number } | undefined;

      if (
        fileField &&
        typeof fileField !== "string" &&
        "arrayBuffer" in fileField
      ) {
        const rateLimited = await enforceImageUploadRateLimits(
          request,
          session.userId,
          "chat",
        );
        if (rateLimited) return rateLimited;

        if (fileField.size > MAX_CONVERSATION_IMAGE_BYTES) {
          return Response.json(
            { error: "Image must be 5 MB or smaller." },
            { status: 400 },
          );
        }

        const buffer = Buffer.from(await fileField.arrayBuffer());
        let safe: { mime: string };
        try {
          safe = assertSafeImageBuffer(buffer, {
            claimedMime: fileField.type,
          });
        } catch (error) {
          if (
            error instanceof Error &&
            error.message === INVALID_IMAGE_BYTES_ERROR
          ) {
            return Response.json(
              { error: "Only JPEG, PNG, or WebP images are allowed." },
              { status: 400 },
            );
          }
          throw error;
        }

        image = {
          buffer,
          mime: safe.mime,
          size: fileField.size,
        };
      }

      if (body.length > 0) {
        await assertTextAllowed({
          surface: "chat",
          fields: [{ name: "message", text: body }],
        });
      }

      if (image) {
        await assertImageAllowed({
          surface: "chat",
          image: { buffer: image.buffer, mime: image.mime },
        });
      }

      const message = await sendMessage(id, session.userId, { body, image });
      return Response.json(message);
    }

    const body = await request.json();
    const data = sendMessageBodySchema.parse(body);
    if (data.body.trim().length === 0) {
      return Response.json(
        { error: "Message must include text or an image." },
        { status: 400 },
      );
    }

    await assertTextAllowed({
      surface: "chat",
      fields: [{ name: "message", text: data.body }],
    });

    const message = await sendMessage(id, session.userId, {
      body: data.body,
    });
    return Response.json(message);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: "Invalid message", details: error.issues },
        { status: 400 },
      );
    }
    const mapped = mapChatError(error);
    if (mapped) return mapped;
    const moderationResponse = contentModerationErrorResponse(error);
    if (moderationResponse) return moderationResponse;
    return Response.json({ error: "Failed to send message" }, { status: 500 });
  }
}
