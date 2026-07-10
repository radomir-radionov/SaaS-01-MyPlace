import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

const persistMocks = vi.hoisted(() => ({
  sendMessage: vi.fn(),
}));

const nsfwMocks = vi.hoisted(() => ({
  classifyImageBuffer: vi.fn(),
}));

const uploadRateLimitMocks = vi.hoisted(() => ({
  enforceImageUploadRateLimits: vi.fn(),
}));

vi.mock("@/domains/chat/server", () => ({
  sendMessage: persistMocks.sendMessage,
}));
vi.mock("@/shared/lib/moderation/nsfw-image", () => ({
  classifyImageBuffer: nsfwMocks.classifyImageBuffer,
}));
vi.mock("@/shared/lib/abuse/content-abuse-guards", () => ({
  enforceImageUploadRateLimits: uploadRateLimitMocks.enforceImageUploadRateLimits,
}));

import {
  IMAGE_TOO_LARGE_ERROR,
  INVALID_MESSAGE_CONTENT_ERROR,
} from "@/domains/chat/schemas";
import { sendConversationMessage } from "@/domains/chat/server/send-message";
import { ContentModerationError } from "@/shared/lib/moderation";

/** Minimal valid PNG signature so magic-byte checks pass. */
const PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
]);

function pngFile(name = "photo.png") {
  return new File([PNG_BYTES], name, { type: "image/png" });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("sendConversationMessage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    uploadRateLimitMocks.enforceImageUploadRateLimits.mockResolvedValue(null);
    persistMocks.sendMessage.mockResolvedValue({
      id: 1,
      body: "Hello",
    });
    nsfwMocks.classifyImageBuffer.mockResolvedValue({
      flagged: false,
      categories: [],
    });
  });

  test("sends text message", async () => {
    const request = new NextRequest(
      "http://localhost/api/conversations/conv-1/messages",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body: "Hello" }),
      },
    );
    const result = await sendConversationMessage({
      request,
      conversationId: "conv-1",
      userId: "user-1",
    });
    expect(result).toEqual({ id: 1, body: "Hello" });
    expect(persistMocks.sendMessage).toHaveBeenCalledWith("conv-1", "user-1", {
      body: "Hello",
    });
  });

  test("blocks locally prohibited chat text before send", async () => {
    const request = new NextRequest(
      "http://localhost/api/conversations/conv-1/messages",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body: "сука message" }),
      },
    );
    await expect(
      sendConversationMessage({
        request,
        conversationId: "conv-1",
        userId: "user-1",
      }),
    ).rejects.toBeInstanceOf(ContentModerationError);
    expect(persistMocks.sendMessage).not.toHaveBeenCalled();
  });

  test("rejects empty message", async () => {
    const request = new NextRequest(
      "http://localhost/api/conversations/conv-1/messages",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body: "   " }),
      },
    );
    await expect(
      sendConversationMessage({
        request,
        conversationId: "conv-1",
        userId: "user-1",
      }),
    ).rejects.toThrow(INVALID_MESSAGE_CONTENT_ERROR);
  });

  test("sends multipart image message", async () => {
    const form = new FormData();
    form.append("body", "Photo attached");
    form.append("file", pngFile());

    const request = new NextRequest(
      "http://localhost/api/conversations/conv-1/messages",
      { method: "POST", body: form },
    );
    const result = await sendConversationMessage({
      request,
      conversationId: "conv-1",
      userId: "user-1",
    });
    expect(result).toEqual({ id: 1, body: "Hello" });
    expect(uploadRateLimitMocks.enforceImageUploadRateLimits).toHaveBeenCalledWith(
      request,
      "user-1",
      "chat",
    );
    expect(persistMocks.sendMessage).toHaveBeenCalled();
  });

  test("returns rate-limit Response before image moderation", async () => {
    uploadRateLimitMocks.enforceImageUploadRateLimits.mockResolvedValue(
      Response.json({ error: "Too many requests" }, { status: 429 }),
    );
    const form = new FormData();
    form.append("file", pngFile());

    const result = await sendConversationMessage({
      request: new NextRequest(
        "http://localhost/api/conversations/conv-1/messages",
        { method: "POST", body: form },
      ),
      conversationId: "conv-1",
      userId: "user-1",
    });
    expect(result).toBeInstanceOf(Response);
    expect((result as Response).status).toBe(429);
    expect(persistMocks.sendMessage).not.toHaveBeenCalled();
  });

  test("blocks NSFWJS-flagged multipart image before send", async () => {
    nsfwMocks.classifyImageBuffer.mockResolvedValue({
      flagged: true,
      categories: ["nsfw/porn"],
    });
    const form = new FormData();
    form.append("file", pngFile());

    await expect(
      sendConversationMessage({
        request: new NextRequest(
          "http://localhost/api/conversations/conv-1/messages",
          { method: "POST", body: form },
        ),
        conversationId: "conv-1",
        userId: "user-1",
      }),
    ).rejects.toBeInstanceOf(ContentModerationError);
    expect(persistMocks.sendMessage).not.toHaveBeenCalled();
  });

  test("rejects unsupported multipart image type", async () => {
    const form = new FormData();
    form.append("file", new File(["x"], "doc.pdf", { type: "application/pdf" }));

    await expect(
      sendConversationMessage({
        request: new NextRequest(
          "http://localhost/api/conversations/conv-1/messages",
          { method: "POST", body: form },
        ),
        conversationId: "conv-1",
        userId: "user-1",
      }),
    ).rejects.toThrow();
    expect(persistMocks.sendMessage).not.toHaveBeenCalled();
  });

  test("rejects oversized multipart image", async () => {
    const form = new FormData();
    form.append(
      "file",
      new File([new Uint8Array(6 * 1024 * 1024)], "big.png", {
        type: "image/png",
      }),
    );

    await expect(
      sendConversationMessage({
        request: new NextRequest(
          "http://localhost/api/conversations/conv-1/messages",
          { method: "POST", body: form },
        ),
        conversationId: "conv-1",
        userId: "user-1",
      }),
    ).rejects.toThrow(IMAGE_TOO_LARGE_ERROR);
    expect(persistMocks.sendMessage).not.toHaveBeenCalled();
  });

  test("returns 400 Response for invalid multipart body", async () => {
    const result = await sendConversationMessage({
      request: new NextRequest(
        "http://localhost/api/conversations/conv-1/messages",
        {
          method: "POST",
          headers: { "content-type": "multipart/form-data; boundary=bad" },
          body: "not-multipart",
        },
      ),
      conversationId: "conv-1",
      userId: "user-1",
    });
    expect(result).toBeInstanceOf(Response);
    expect((result as Response).status).toBe(400);
  });
});
