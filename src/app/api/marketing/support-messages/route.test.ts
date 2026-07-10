import { beforeEach, describe, expect, test, vi } from "vitest";

import { nextJsonRequest, readJson } from "@/test/route-handler-helpers";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  listSupportMessages: vi.fn(),
  getSupportMessageById: vi.fn(),
  markSupportMessageRead: vi.fn(),
}));

vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/domains/marketing/server/support-messages", () => ({
  listSupportMessages: mocks.listSupportMessages,
  getSupportMessageById: mocks.getSupportMessageById,
  markSupportMessageRead: mocks.markSupportMessageRead,
}));

import { GET as GET_LIST } from "./route";
import { GET as GET_ONE, PATCH } from "./[id]/route";

const platformAdmin = {
  id: "admin-1",
  email: "admin@example.com",
  app_metadata: { platform_admin: true },
  user_metadata: {},
};

const sampleMessage = {
  id: 7,
  email: "user@example.com",
  message: "Need help with my listing settings please.",
  userId: "user-1",
  locale: "en",
  category: "contact",
  reportContext: null,
  attachments: [],
  createdAt: "2026-07-10T10:00:00.000Z",
  readAt: null,
};

describe("GET /api/marketing/support-messages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue(platformAdmin);
    mocks.listSupportMessages.mockResolvedValue([sampleMessage]);
  });

  test("returns 401 without session", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await GET_LIST(
      nextJsonRequest("/api/marketing/support-messages", "GET"),
    );
    expect(response.status).toBe(401);
  });

  test("returns 403 for non-platform-admin", async () => {
    mocks.getSessionUser.mockResolvedValue({
      ...platformAdmin,
      app_metadata: {},
    });
    const response = await GET_LIST(
      nextJsonRequest("/api/marketing/support-messages", "GET"),
    );
    expect(response.status).toBe(403);
  });

  test("lists messages for platform admin", async () => {
    const response = await GET_LIST(
      nextJsonRequest("/api/marketing/support-messages?limit=10", "GET"),
    );
    expect(response.status).toBe(200);
    const body = await readJson<{ messages: typeof sampleMessage[] }>(response);
    expect(body.messages).toEqual([sampleMessage]);
    expect(mocks.listSupportMessages).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 10 }),
    );
  });

  test("returns 503 when table is missing", async () => {
    mocks.listSupportMessages.mockRejectedValue(
      new Error("support_messages table is not available"),
    );
    const response = await GET_LIST(
      nextJsonRequest("/api/marketing/support-messages", "GET"),
    );
    expect(response.status).toBe(503);
  });
});

describe("GET/PATCH /api/marketing/support-messages/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue(platformAdmin);
    mocks.getSupportMessageById.mockResolvedValue(sampleMessage);
    mocks.markSupportMessageRead.mockResolvedValue({
      ...sampleMessage,
      readAt: "2026-07-10T12:00:00.000Z",
    });
  });

  test("returns a single message", async () => {
    const response = await GET_ONE(
      nextJsonRequest("/api/marketing/support-messages/7", "GET"),
      { params: Promise.resolve({ id: "7" }) },
    );
    expect(response.status).toBe(200);
    const body = await readJson<{ message: typeof sampleMessage }>(response);
    expect(body.message.id).toBe(7);
  });

  test("returns 404 when missing", async () => {
    mocks.getSupportMessageById.mockResolvedValue(null);
    const response = await GET_ONE(
      nextJsonRequest("/api/marketing/support-messages/99", "GET"),
      { params: Promise.resolve({ id: "99" }) },
    );
    expect(response.status).toBe(404);
  });

  test("marks message read", async () => {
    const response = await PATCH(
      nextJsonRequest("/api/marketing/support-messages/7", "PATCH"),
      { params: Promise.resolve({ id: "7" }) },
    );
    expect(response.status).toBe(200);
    expect(mocks.markSupportMessageRead).toHaveBeenCalledWith(7);
    const body = await readJson<{ message: { readAt: string | null } }>(
      response,
    );
    expect(body.message.readAt).toBeTruthy();
  });

  test("rejects invalid id", async () => {
    const response = await GET_ONE(
      nextJsonRequest("/api/marketing/support-messages/abc", "GET"),
      { params: Promise.resolve({ id: "abc" }) },
    );
    expect(response.status).toBe(400);
  });

  test("returns 401 without session on GET by id", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await GET_ONE(
      nextJsonRequest("/api/marketing/support-messages/7", "GET"),
      { params: Promise.resolve({ id: "7" }) },
    );
    expect(response.status).toBe(401);
  });

  test("returns 403 for non-platform-admin on PATCH", async () => {
    mocks.getSessionUser.mockResolvedValue({
      ...platformAdmin,
      app_metadata: {},
    });
    const response = await PATCH(
      nextJsonRequest("/api/marketing/support-messages/7", "PATCH"),
      { params: Promise.resolve({ id: "7" }) },
    );
    expect(response.status).toBe(403);
  });

  test("rejects invalid id on PATCH", async () => {
    const response = await PATCH(
      nextJsonRequest("/api/marketing/support-messages/abc", "PATCH"),
      { params: Promise.resolve({ id: "abc" }) },
    );
    expect(response.status).toBe(400);
  });

  test("returns 404 when mark-read finds nothing", async () => {
    mocks.markSupportMessageRead.mockResolvedValue(null);
    const response = await PATCH(
      nextJsonRequest("/api/marketing/support-messages/99", "PATCH"),
      { params: Promise.resolve({ id: "99" }) },
    );
    expect(response.status).toBe(404);
  });

  test("returns 503 when GET by id hits missing table", async () => {
    mocks.getSupportMessageById.mockRejectedValue(
      new Error("support_messages table is not available"),
    );
    const response = await GET_ONE(
      nextJsonRequest("/api/marketing/support-messages/7", "GET"),
      { params: Promise.resolve({ id: "7" }) },
    );
    expect(response.status).toBe(503);
  });

  test("returns 500 when PATCH throws unexpected error", async () => {
    mocks.markSupportMessageRead.mockRejectedValue(new Error("db down"));
    const response = await PATCH(
      nextJsonRequest("/api/marketing/support-messages/7", "PATCH"),
      { params: Promise.resolve({ id: "7" }) },
    );
    expect(response.status).toBe(500);
  });
});
