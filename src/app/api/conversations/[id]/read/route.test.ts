import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireSessionUser: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  markConversationReadToLatest: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireSessionUser: accessMocks.requireSessionUser,
}));
vi.mock("@/domains/chat/server", () => ({
  markConversationReadToLatest: domainMocks.markConversationReadToLatest,
}));

import {
  CONVERSATION_NOT_FOUND_ERROR,
  MESSAGING_UNAVAILABLE_ERROR,
  NOT_CONVERSATION_PARTICIPANT_ERROR,
} from "@/domains/chat/schemas";

import { POST } from "./route";

const ctx = mockRouteContext({ id: "conv-1" });

describe("POST /api/conversations/:id/read", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: true,
      userId: "user-1",
    });
    domainMocks.markConversationReadToLatest.mockResolvedValue(undefined);
  });

  test("returns 401 without session", async () => {
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await POST(
      new Request("https://myplace.test/api/conversations/conv-1/read", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("marks conversation read", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/conversations/conv-1/read", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.markConversationReadToLatest).toHaveBeenCalledWith(
      "conv-1",
      "user-1",
    );
  });

  test("returns 404 when conversation is missing", async () => {
    domainMocks.markConversationReadToLatest.mockRejectedValue(
      new Error(CONVERSATION_NOT_FOUND_ERROR),
    );
    const response = await POST(
      new Request("https://myplace.test/api/conversations/conv-1/read", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 403 when user is not a participant", async () => {
    domainMocks.markConversationReadToLatest.mockRejectedValue(
      new Error(NOT_CONVERSATION_PARTICIPANT_ERROR),
    );
    const response = await POST(
      new Request("https://myplace.test/api/conversations/conv-1/read", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 503 when messaging is unavailable", async () => {
    domainMocks.markConversationReadToLatest.mockRejectedValue(
      new Error(MESSAGING_UNAVAILABLE_ERROR),
    );
    const response = await POST(
      new Request("https://myplace.test/api/conversations/conv-1/read", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(503);
  });

  test("returns 500 on unexpected failure", async () => {
    domainMocks.markConversationReadToLatest.mockRejectedValue(new Error("boom"));
    const response = await POST(
      new Request("https://myplace.test/api/conversations/conv-1/read", {
        method: "POST",
      }),
      ctx,
    );
    expect(response.status).toBe(500);
  });
});
