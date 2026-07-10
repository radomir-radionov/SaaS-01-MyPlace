import {
  IMAGE_TOO_LARGE_ERROR,
  INVALID_MESSAGE_CONTENT_ERROR,
  sendMessageBodySchema,
  type ConversationMessage,
} from "@/domains/chat/schemas";
import { MAX_CONVERSATION_IMAGE_BYTES } from "@/domains/chat/image-constants";
import {
  sendMessage,
  type SendMessagePayload,
} from "@/domains/chat/server";
import { enforceImageUploadRateLimits } from "@/shared/lib/abuse/content-abuse-guards";
import { assertImageAllowed } from "@/shared/lib/moderation/assert-image";
import { assertTextAllowed } from "@/shared/lib/moderation";
import {
  INVALID_IMAGE_BYTES_ERROR,
  assertSafeImageBuffer,
} from "@/shared/lib/uploads/image-bytes";

async function parseMultipartPayload(
  request: Request,
  userId: string,
): Promise<SendMessagePayload | Response> {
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
  let image: SendMessagePayload["image"];

  if (
    fileField &&
    typeof fileField !== "string" &&
    "arrayBuffer" in fileField
  ) {
    const rateLimited = await enforceImageUploadRateLimits(
      request,
      userId,
      "chat",
    );
    if (rateLimited) return rateLimited;

    if (fileField.size > MAX_CONVERSATION_IMAGE_BYTES) {
      throw new Error(IMAGE_TOO_LARGE_ERROR);
    }

    const buffer = Buffer.from(await fileField.arrayBuffer());
    const safe = assertSafeImageBuffer(buffer, {
      claimedMime: fileField.type,
    });

    image = {
      buffer,
      mime: safe.mime,
      size: fileField.size,
    };
  }

  return { body, image };
}

async function parseJsonPayload(request: Request): Promise<SendMessagePayload> {
  const body = await request.json();
  const data = sendMessageBodySchema.parse(body);
  if (data.body.trim().length === 0) {
    throw new Error(INVALID_MESSAGE_CONTENT_ERROR);
  }
  return { body: data.body };
}

async function moderatePayload(payload: SendMessagePayload): Promise<void> {
  if (payload.body.trim().length > 0) {
    await assertTextAllowed({
      surface: "chat",
      fields: [{ name: "message", text: payload.body }],
    });
  }

  if (payload.image) {
    await assertImageAllowed({
      surface: "chat",
      image: { buffer: payload.image.buffer, mime: payload.image.mime },
    });
  }
}

/**
 * Parse JSON or multipart chat message, enforce image upload rate limits,
 * run text/image moderation, then persist via `sendMessage`.
 *
 * Returns a `Response` for early HTTP exits (bad multipart, rate limit).
 * Throws Zod / chat / moderation / image-byte errors for the route to map.
 */
export async function sendConversationMessage(input: {
  readonly request: Request;
  readonly conversationId: string;
  readonly userId: string;
}): Promise<ConversationMessage | Response> {
  const contentType = input.request.headers.get("content-type") ?? "";

  let payload: SendMessagePayload | Response;
  if (contentType.includes("multipart/form-data")) {
    payload = await parseMultipartPayload(input.request, input.userId);
  } else {
    payload = await parseJsonPayload(input.request);
  }

  if (payload instanceof Response) return payload;

  await moderatePayload(payload);

  return sendMessage(input.conversationId, input.userId, payload);
}

export { INVALID_IMAGE_BYTES_ERROR };
