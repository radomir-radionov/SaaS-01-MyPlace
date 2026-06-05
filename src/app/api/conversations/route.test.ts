import { beforeEach, describe, expect, test, vi } from "vitest";

import { nextJsonRequest } from "@/test/route-handler-helpers";

const accessMocks = vi.hoisted(() => ({
  requireSessionUser: vi.fn(),
  requireShopperRole: vi.fn(),
}));

const domainMocks = vi.hoisted(() => ({
  listConversationsForUser: vi.fn(),
  getOrCreateConversation: vi.fn(),
  isBusinessOwnedByUser: vi.fn(),
}));

vi.mock("@/app/api/_lib/business-access-auth", () => ({
  requireSessionUser: accessMocks.requireSessionUser,
  requireShopperRole: accessMocks.requireShopperRole,
}));
vi.mock("@/domains/chat/server", () => ({
  listConversationsForUser: domainMocks.listConversationsForUser,
  getOrCreateConversation: domainMocks.getOrCreateConversation,
}));
vi.mock("@/domains/business/server/ownership", () => ({
  isBusinessOwnedByUser: domainMocks.isBusinessOwnedByUser,
}));

import {
  CANNOT_MESSAGE_OWN_BUSINESS_ERROR,
  MESSAGING_UNAVAILABLE_ERROR,
  NO_BUSINESS_OWNER_ERROR,
} from "@/domains/chat/schemas";

import { GET, POST } from "./route";

describe("GET /api/conversations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: true,
      userId: "user-1",
    });
    domainMocks.listConversationsForUser.mockResolvedValue([]);
  });

  test("returns 401 without session", async () => {
    accessMocks.requireSessionUser.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await GET();
    expect(response.status).toBe(401);
  });

  test("lists conversations", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(domainMocks.listConversationsForUser).toHaveBeenCalledWith("user-1");
  });

  test("maps messaging unavailable errors", async () => {
    domainMocks.listConversationsForUser.mockRejectedValue(
      new Error(MESSAGING_UNAVAILABLE_ERROR),
    );
    const response = await GET();
    expect(response.status).toBe(503);
  });

  test("returns 500 on unexpected list failure", async () => {
    domainMocks.listConversationsForUser.mockRejectedValue(new Error("boom"));
    const response = await GET();
    expect(response.status).toBe(500);
  });
});

describe("POST /api/conversations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: true,
      userId: "user-1",
      role: "client",
    });
    domainMocks.isBusinessOwnedByUser.mockResolvedValue(false);
    domainMocks.getOrCreateConversation.mockResolvedValue({
      id: "conv-1",
      businessId: 1,
    });
  });

  test("returns 401 when unauthorized", async () => {
    accessMocks.requireShopperRole.mockResolvedValue({
      ok: false,
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    });
    const response = await POST(
      nextJsonRequest("/api/conversations", "POST", { businessId: 1 }),
    );
    expect(response.status).toBe(401);
  });

  test("creates conversation", async () => {
    const response = await POST(
      nextJsonRequest("/api/conversations", "POST", { businessId: 1 }),
    );
    expect(response.status).toBe(200);
    expect(domainMocks.getOrCreateConversation).toHaveBeenCalled();
  });

  test("rejects invalid businessId", async () => {
    const response = await POST(
      nextJsonRequest("/api/conversations", "POST", { businessId: 0 }),
    );
    expect(response.status).toBe(400);
  });

  test("rejects messaging own business", async () => {
    domainMocks.isBusinessOwnedByUser.mockResolvedValue(true);
    const response = await POST(
      nextJsonRequest("/api/conversations", "POST", { businessId: 1 }),
    );
    expect(response.status).toBe(403);
    const body = (await response.json()) as { code?: string };
    expect(body.code).toBe(CANNOT_MESSAGE_OWN_BUSINESS_ERROR);
  });

  test("maps no-owner business errors", async () => {
    domainMocks.getOrCreateConversation.mockRejectedValue(
      new Error(NO_BUSINESS_OWNER_ERROR),
    );
    const response = await POST(
      nextJsonRequest("/api/conversations", "POST", { businessId: 1 }),
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { status?: string };
    expect(body.status).toBe("no-owner");
  });

  test("maps business not found errors", async () => {
    domainMocks.getOrCreateConversation.mockRejectedValue(
      new Error("Business not found"),
    );
    const response = await POST(
      nextJsonRequest("/api/conversations", "POST", { businessId: 1 }),
    );
    expect(response.status).toBe(404);
  });

  test("returns 500 on unexpected create failure", async () => {
    domainMocks.getOrCreateConversation.mockRejectedValue(new Error("boom"));
    const response = await POST(
      nextJsonRequest("/api/conversations", "POST", { businessId: 1 }),
    );
    expect(response.status).toBe(500);
  });
});
