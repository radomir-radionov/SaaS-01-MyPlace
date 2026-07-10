import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";

import { mockRouteContext, nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireSessionUser: vi.fn(),
  assertProfileNotBanned: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  listMessages: vi.fn(),
  sendConversationMessage: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireSessionUser: accessMocks.requireSessionUser,
  assertProfileNotBanned: accessMocks.assertProfileNotBanned,
}));
vi.mock("@/domains/chat/server", () => ({
  listMessages: domainMocks.listMessages,
}));
vi.mock("@/domains/chat/server/send-message", () => ({
  INVALID_IMAGE_BYTES_ERROR: "INVALID_IMAGE_BYTES",
  sendConversationMessage: domainMocks.sendConversationMessage,
}));

import {
  CONVERSATION_NOT_FOUND_ERROR,
  MESSAGING_UNAVAILABLE_ERROR,
  NOT_CONVERSATION_PARTICIPANT_ERROR,
} from "@/domains/chat/schemas";

import { GET, POST } from "./route";

const ctx = mockRouteContext({ id: "conv-1" });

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
    domainMocks.sendConversationMessage.mockResolvedValue({
      id: 1,
      body: "Hello",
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
    expect(domainMocks.sendConversationMessage).not.toHaveBeenCalled();
  });

  test("returns 403 when profile is banned", async () => {
    accessMocks.assertProfileNotBanned.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });
    const response = await POST(
      nextJsonRequest("/api/conversations/conv-1/messages", "POST", {
        body: "Hello",
      }),
      ctx,
    );
    expect(response.status).toBe(403);
    expect(domainMocks.sendConversationMessage).not.toHaveBeenCalled();
  });

  test("sends message via domain helper", async () => {
    const request = nextJsonRequest("/api/conversations/conv-1/messages", "POST", {
      body: "Hello",
    });
    const response = await POST(request, ctx);
    expect(response.status).toBe(200);
    expect(domainMocks.sendConversationMessage).toHaveBeenCalledWith({
      request,
      conversationId: "conv-1",
      userId: "user-1",
    });
  });

  test("returns early Response from domain helper", async () => {
    domainMocks.sendConversationMessage.mockResolvedValue(
      Response.json({ error: "Too many requests" }, { status: 429 }),
    );
    const response = await POST(
      nextJsonRequest("/api/conversations/conv-1/messages", "POST", {
        body: "Hello",
      }),
      ctx,
    );
    expect(response.status).toBe(429);
  });

  test("returns 403 when user is not a participant", async () => {
    domainMocks.sendConversationMessage.mockRejectedValue(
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

  test("returns 500 when send fails unexpectedly", async () => {
    domainMocks.sendConversationMessage.mockRejectedValue(new Error("db down"));
    const response = await POST(
      nextJsonRequest("/api/conversations/conv-1/messages", "POST", {
        body: "Hello",
      }),
      ctx,
    );
    expect(response.status).toBe(500);
  });

  test("returns 503 when messaging is unavailable", async () => {
    domainMocks.sendConversationMessage.mockRejectedValue(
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
