import { beforeEach, describe, expect, test, vi } from "vitest";

import { NOT_CONVERSATION_PARTICIPANT_ERROR } from "@/domains/chat/schemas";
import { nextJsonRequest } from "@/test/route-handler-helpers";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  assertProfileNotBanned: vi.fn(),
  enforceContentReportRateLimits: vi.fn(),
  resolveContentReportContext: vi.fn(),
  recordContentReportAndMaybeAct: vi.fn(),
  insertSupportMessage: vi.fn(),
}));

vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/app/api/_lib/business-access-auth", () => ({
  PROFILE_BANNED_CODE: "PROFILE_BANNED",
  assertProfileNotBanned: mocks.assertProfileNotBanned,
}));
vi.mock("@/shared/lib/abuse/content-abuse-guards", () => ({
  enforceContentReportRateLimits: mocks.enforceContentReportRateLimits,
}));
vi.mock("@/domains/marketing/server/content-reports", () => ({
  resolveContentReportContext: mocks.resolveContentReportContext,
  formatContentReportMessage: vi.fn(() => "formatted report"),
  recordContentReportAndMaybeAct: mocks.recordContentReportAndMaybeAct,
  CONTENT_REPORTS_UNAVAILABLE_ERROR: "content_reports table is not available",
}));
vi.mock("@/domains/marketing/server/support-messages", () => ({
  insertSupportMessage: mocks.insertSupportMessage,
}));
vi.mock("@/domains/marketing/server/support-contact-notify", () => ({
  sendContentReportNotification: vi.fn(),
}));

async function loadRoute() {
  vi.resetModules();
  mocks.getSessionUser.mockResolvedValue({
    id: "user-1",
    email: "reporter@example.com",
  });
  mocks.assertProfileNotBanned.mockResolvedValue({ ok: true });
  mocks.enforceContentReportRateLimits.mockResolvedValue(null);
  mocks.resolveContentReportContext.mockResolvedValue({
    targetType: "business_profile",
    reason: "spam",
    targetId: "1",
    targetLabel: "Demo Salon",
    businessSlug: "demo-salon",
    url: "https://myplace.test/business/demo-salon",
  });
  mocks.recordContentReportAndMaybeAct.mockResolvedValue(undefined);
  mocks.insertSupportMessage.mockResolvedValue({ id: 42 });
  return import("./route");
}

describe("POST /api/marketing/report", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("accepts a valid business profile report", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      nextJsonRequest("/api/marketing/report", "POST", {
        targetType: "business_profile",
        businessSlug: "demo-salon",
        reason: "spam",
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.recordContentReportAndMaybeAct).toHaveBeenCalled();
    expect(mocks.insertSupportMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "report",
        userId: "user-1",
      }),
    );
  });

  test("returns 429 when rate limited", async () => {
    const { POST } = await loadRoute();
    mocks.enforceContentReportRateLimits.mockResolvedValue(
      Response.json({ error: "Too many requests. Try again later." }, { status: 429 }),
    );
    const response = await POST(
      nextJsonRequest("/api/marketing/report", "POST", {
        targetType: "business_profile",
        businessSlug: "demo-salon",
        reason: "spam",
      }),
    );
    expect(response.status).toBe(429);
    expect(mocks.recordContentReportAndMaybeAct).not.toHaveBeenCalled();
  });

  test("returns 403 when reporter is banned", async () => {
    const { POST } = await loadRoute();
    mocks.assertProfileNotBanned.mockResolvedValue({
      ok: false,
      response: Response.json(
        { error: "banned", code: "PROFILE_BANNED" },
        { status: 403 },
      ),
    });
    const response = await POST(
      nextJsonRequest("/api/marketing/report", "POST", {
        targetType: "business_profile",
        businessSlug: "demo-salon",
        reason: "spam",
      }),
    );
    expect(response.status).toBe(403);
  });

  test("accepts a catalog product report", async () => {
    const { POST } = await loadRoute();
    mocks.resolveContentReportContext.mockResolvedValue({
      targetType: "product",
      reason: "illegal",
      targetId: "7",
      targetLabel: "Mug",
      itemId: 7,
      url: "https://myplace.test/business/demo-salon/products/mug",
    });
    const response = await POST(
      nextJsonRequest("/api/marketing/report", "POST", {
        targetType: "product",
        itemId: 7,
        reason: "illegal",
      }),
    );
    expect(response.status).toBe(200);
  });

  test("returns 409 when already reported", async () => {
    const { POST } = await loadRoute();
    mocks.recordContentReportAndMaybeAct.mockRejectedValue(
      new Error("Already reported"),
    );
    const response = await POST(
      nextJsonRequest("/api/marketing/report", "POST", {
        targetType: "service",
        itemId: 5,
        reason: "spam",
      }),
    );
    expect(response.status).toBe(409);
  });

  test("returns 401 when not signed in", async () => {
    const { POST } = await loadRoute();
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await POST(
      nextJsonRequest("/api/marketing/report", "POST", {
        targetType: "business_profile",
        businessSlug: "demo-salon",
        reason: "spam",
      }),
    );
    expect(response.status).toBe(401);
  });

  test("returns 403 when user is not a conversation participant", async () => {
    const { POST } = await loadRoute();
    mocks.resolveContentReportContext.mockRejectedValue(
      new Error(NOT_CONVERSATION_PARTICIPANT_ERROR),
    );
    const response = await POST(
      nextJsonRequest("/api/marketing/report", "POST", {
        targetType: "message",
        conversationId: "00000000-0000-4000-8000-000000000001",
        messageId: 1,
        reason: "spam",
      }),
    );
    expect(response.status).toBe(403);
  });

  test("returns 401 when session has no email", async () => {
    const { POST } = await loadRoute();
    mocks.getSessionUser.mockResolvedValue({ id: "user-1", email: "  " });
    const response = await POST(
      nextJsonRequest("/api/marketing/report", "POST", {
        targetType: "business_profile",
        businessSlug: "demo-salon",
        reason: "spam",
      }),
    );
    expect(response.status).toBe(401);
  });

  test("returns 400 for invalid JSON", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      new Request("https://myplace.test/api/marketing/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 400 for invalid body", async () => {
    const { POST } = await loadRoute();
    const response = await POST(
      nextJsonRequest("/api/marketing/report", "POST", {
        targetType: "business_profile",
        reason: "spam",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("maps not-found and forbidden report errors", async () => {
    const { POST } = await loadRoute();
    for (const [message, status] of [
      ["Business not found", 404],
      ["Message not found", 404],
      ["Conversation not found", 404],
      ["Product not found", 404],
      ["Service not found", 404],
      ["Cannot report yourself", 403],
      ["Forbidden", 403],
      ["content_reports table is not available", 503],
      ["support_messages table is not available", 503],
    ] as const) {
      mocks.resolveContentReportContext.mockRejectedValueOnce(new Error(message));
      const response = await POST(
        nextJsonRequest("/api/marketing/report", "POST", {
          targetType: "business_profile",
          businessSlug: "demo-salon",
          reason: "spam",
        }),
      );
      expect(response.status).toBe(status);
    }
  });

  test("returns 500 on unexpected failures", async () => {
    const { POST } = await loadRoute();
    mocks.resolveContentReportContext.mockRejectedValue(new Error("boom"));
    const response = await POST(
      nextJsonRequest("/api/marketing/report", "POST", {
        targetType: "business_profile",
        businessSlug: "demo-salon",
        reason: "spam",
      }),
    );
    expect(response.status).toBe(500);
  });

  test("still succeeds when email notification fails", async () => {
    const { POST } = await loadRoute();
    const { sendContentReportNotification } = await import(
      "@/domains/marketing/server/support-contact-notify"
    );
    vi.mocked(sendContentReportNotification).mockRejectedValueOnce(
      new Error("smtp down"),
    );
    const response = await POST(
      nextJsonRequest("/api/marketing/report", "POST", {
        targetType: "business_profile",
        businessSlug: "demo-salon",
        reason: "spam",
      }),
    );
    expect(response.status).toBe(200);
  });
});
