import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockRouteContext } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireActiveSessionUser: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  deleteConversation: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireActiveSessionUser: accessMocks.requireActiveSessionUser,
}));
vi.mock("@/domains/chat/server", () => ({
  deleteConversation: domainMocks.deleteConversation,
}));

import {
  CONVERSATION_NOT_FOUND_ERROR,
  MESSAGING_UNAVAILABLE_ERROR,
  NOT_CONVERSATION_PARTICIPANT_ERROR,
} from "@/domains/chat/schemas";

import { DELETE } from "./route";

const ctx = mockRouteContext({ id: "conv-1" });

describe("DELETE /api/conversations/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireActiveSessionUser.mockResolvedValue({
      ok: true,
      userId: "user-1",
    });
    domainMocks.deleteConversation.mockResolvedValue(undefined);
  });

  test("returns 401 without session", async () => {
    accessMocks.requireActiveSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await DELETE(
      new Request("https://myplace.test/api/conversations/conv-1", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(response.status).toBe(401);
  });

  test("deletes conversation", async () => {
    const response = await DELETE(
      new Request("https://myplace.test/api/conversations/conv-1", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(response.status).toBe(200);
    expect(domainMocks.deleteConversation).toHaveBeenCalledWith(
      "conv-1",
      "user-1",
    );
  });

  test("returns 404 when conversation is missing", async () => {
    domainMocks.deleteConversation.mockRejectedValue(
      new Error(CONVERSATION_NOT_FOUND_ERROR),
    );
    const response = await DELETE(
      new Request("https://myplace.test/api/conversations/conv-1", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(response.status).toBe(404);
  });

  test("returns 403 when user is not a participant", async () => {
    domainMocks.deleteConversation.mockRejectedValue(
      new Error(NOT_CONVERSATION_PARTICIPANT_ERROR),
    );
    const response = await DELETE(
      new Request("https://myplace.test/api/conversations/conv-1", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(response.status).toBe(403);
  });

  test("returns 503 when messaging is unavailable", async () => {
    domainMocks.deleteConversation.mockRejectedValue(
      new Error(MESSAGING_UNAVAILABLE_ERROR),
    );
    const response = await DELETE(
      new Request("https://myplace.test/api/conversations/conv-1", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(response.status).toBe(503);
  });

  test("returns 500 on unexpected delete failure", async () => {
    domainMocks.deleteConversation.mockRejectedValue(new Error("boom"));
    const response = await DELETE(
      new Request("https://myplace.test/api/conversations/conv-1", {
        method: "DELETE",
      }),
      ctx,
    );
    expect(response.status).toBe(500);
  });
});
