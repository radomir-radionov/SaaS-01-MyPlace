import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

import { mockRouteContext, nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireSessionUser: vi.fn(),
  assertProfileNotBanned: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  listMessages: vi.fn(),
  sendMessage: vi.fn(),
}));

const nsfwMocks = vi.hoisted(() => ({
  classifyImageBuffer: vi.fn(),
}));

const uploadRateLimitMocks = vi.hoisted(() => ({
  enforceImageUploadRateLimits: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireSessionUser: accessMocks.requireSessionUser,
  assertProfileNotBanned: accessMocks.assertProfileNotBanned,
}));
vi.mock("@/domains/chat/server", () => ({
  listMessages: domainMocks.listMessages,
  sendMessage: domainMocks.sendMessage,
}));
vi.mock("@/shared/lib/moderation/nsfw-image", () => ({
  classifyImageBuffer: nsfwMocks.classifyImageBuffer,
}));
vi.mock("@/shared/lib/abuse/content-abuse-guards", () => ({
  enforceImageUploadRateLimits: uploadRateLimitMocks.enforceImageUploadRateLimits,
}));

import {
  CONVERSATION_NOT_FOUND_ERROR,
  MESSAGING_UNAVAILABLE_ERROR,
  NOT_CONVERSATION_PARTICIPANT_ERROR,
} from "@/domains/chat/schemas";

import { GET, POST } from "./route";

const ctx = mockRouteContext({ id: "conv-1" });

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

describe("GET /api/conversations/:id/messages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: true,
      userId: "user-1",
    });
    domainMocks.listMessages.mockResolvedValue({ messages: [], hasMore: false });
  });

  test("returns 401 without session", async () => {
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await GET(
      new NextRequest("http://localhost/api/conversations/conv-1/messages"),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("lists messages", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/conversations/conv-1/messages"),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.listMessages).toHaveBeenCalled();
  });

  test("passes pagination query params", async () => {
    const response = await GET(
      new NextRequest(
        "http://localhost/api/conversations/conv-1/messages?limit=25&before=99",
      ),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.listMessages).toHaveBeenCalledWith("conv-1", "user-1", {
      limit: 25,
      beforeId: 99,
    });
  });

  test("returns 403 when user is not a participant", async () => {
    domainMocks.listMessages.mockRejectedValue(
      new Error(NOT_CONVERSATION_PARTICIPANT_ERROR),
    );
    const response = await GET(
      new NextRequest("http://localhost/api/conversations/conv-1/messages"),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 503 when messaging is unavailable", async () => {
    domainMocks.listMessages.mockRejectedValue(
      new Error(MESSAGING_UNAVAILABLE_ERROR),
    );
    const response = await GET(
      new NextRequest("http://localhost/api/conversations/conv-1/messages"),
      ctx,
    );
    expect(response.status).toBe(503);
  });

  test("returns 500 when listing fails unexpectedly", async () => {
    domainMocks.listMessages.mockRejectedValue(new Error("db down"));
    const response = await GET(
      new NextRequest("http://localhost/api/conversations/conv-1/messages"),
      ctx,
    );
    expect(response.status).toBe(500);
  });

  test("returns 404 when conversation is missing", async () => {
    domainMocks.listMessages.mockRejectedValue(
      new Error(CONVERSATION_NOT_FOUND_ERROR),
    );
    const response = await GET(
      new NextRequest("http://localhost/api/conversations/conv-1/messages"),
      ctx,
    );
    expect(response.status).toBe(404);
  });
});

describe("POST /api/conversations/:id/messages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: true,
      userId: "user-1",
    });
    accessMocks.assertProfileNotBanned.mockResolvedValue({ ok: true });
    uploadRateLimitMocks.enforceImageUploadRateLimits.mockResolvedValue(null);
    domainMocks.sendMessage.mockResolvedValue({
      id: 1,
      body: "Hello",
    });
    nsfwMocks.classifyImageBuffer.mockResolvedValue({
      flagged: false,
      categories: [],
    });
  });

  test("returns 401 without session", async () => {
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await POST(
      nextJsonRequest("/api/conversations/conv-1/messages", "POST", {
        body: "Hello",
      }),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("sends text message", async () => {
    const response = await POST(
      nextJsonRequest("/api/conversations/conv-1/messages", "POST", {
        body: "Hello",
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.sendMessage).toHaveBeenCalled();
  });

  test("blocks locally prohibited chat text before send", async () => {
    const response = await POST(
      nextJsonRequest("/api/conversations/conv-1/messages", "POST", {
        body: "сука message",
      }),
      ctx,
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.code).toBe("CONTENT_BLOCKED");
    expect(domainMocks.sendMessage).not.toHaveBeenCalled();
  });

  test("rejects empty message", async () => {
    const response = await POST(
      nextJsonRequest("/api/conversations/conv-1/messages", "POST", {
        body: "   ",
      }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("sends multipart image message", async () => {
    const form = new FormData();
    form.append("body", "Photo attached");
    form.append("file", pngFile());

    const response = await POST(
      new NextRequest("http://localhost/api/conversations/conv-1/messages", {
        method: "POST",
        body: form,
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.sendMessage).toHaveBeenCalled();
  });

  test("blocks NSFWJS-flagged multipart image before send", async () => {
    nsfwMocks.classifyImageBuffer.mockResolvedValue({
      flagged: true,
      categories: ["nsfw/porn"],
    });
    const form = new FormData();
    form.append("file", pngFile());

    const response = await POST(
      new NextRequest("http://localhost/api/conversations/conv-1/messages", {
        method: "POST",
        body: form,
      }),
      ctx,
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.code).toBe("CONTENT_BLOCKED");
    expect(domainMocks.sendMessage).not.toHaveBeenCalled();
  });

  test("rejects unsupported multipart image type", async () => {
    const form = new FormData();
    form.append("file", new File(["x"], "doc.pdf", { type: "application/pdf" }));

    const response = await POST(
      new NextRequest("http://localhost/api/conversations/conv-1/messages", {
        method: "POST",
        body: form,
      }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("rejects oversized multipart image", async () => {
    const form = new FormData();
    form.append(
      "file",
      new File([new Uint8Array(6 * 1024 * 1024)], "big.png", {
        type: "image/png",
      }),
    );

    const response = await POST(
      new NextRequest("http://localhost/api/conversations/conv-1/messages", {
        method: "POST",
        body: form,
      }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("returns 403 when user is not a participant", async () => {
    domainMocks.sendMessage.mockRejectedValue(
      new Error(NOT_CONVERSATION_PARTICIPANT_ERROR),
    );
    const response = await POST(
      nextJsonRequest("/api/conversations/conv-1/messages", "POST", {
        body: "Hello",
      }),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 400 for invalid JSON message body", async () => {
    const response = await POST(
      nextJsonRequest("/api/conversations/conv-1/messages", "POST", {
        body: 123,
      }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid multipart body", async () => {
    const response = await POST(
      new NextRequest("http://localhost/api/conversations/conv-1/messages", {
        method: "POST",
        headers: { "content-type": "multipart/form-data; boundary=bad" },
        body: "not-multipart",
      }),
      ctx,
    );
    expect(response.status).toBe(400);
  });

  test("returns 500 when send fails unexpectedly", async () => {
    domainMocks.sendMessage.mockRejectedValue(new Error("db down"));
    const response = await POST(
      nextJsonRequest("/api/conversations/conv-1/messages", "POST", {
        body: "Hello",
      }),
      ctx,
    );
    expect(response.status).toBe(500);
  });

  test("returns 503 when messaging is unavailable", async () => {
    domainMocks.sendMessage.mockRejectedValue(
      new Error(MESSAGING_UNAVAILABLE_ERROR),
    );
    const response = await POST(
      nextJsonRequest("/api/conversations/conv-1/messages", "POST", {
        body: "Hello",
      }),
      ctx,
    );
    expect(response.status).toBe(503);
  });
});
