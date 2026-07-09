import { beforeEach, describe, expect, test, vi } from "vitest";

import { nextJsonRequest } from "@/test/route-handler-helpers";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  insertSupportMessage: vi.fn(),
  patchSupportMessageAttachments: vi.fn(),
  getSupabaseAdmin: vi.fn(),
  sendSupportContactNotification: vi.fn(),
}));

vi.mock("@/domains/auth/server/get-session-user", () => ({
  getSessionUser: mocks.getSessionUser,
}));
vi.mock("@/domains/marketing/server/support-messages", () => ({
  insertSupportMessage: mocks.insertSupportMessage,
  patchSupportMessageAttachments: mocks.patchSupportMessageAttachments,
}));
vi.mock("@/domains/marketing/server/support-contact-upload", () => ({
  isAllowedSupportContactMime: vi.fn().mockReturnValue(true),
  uploadSupportContactFiles: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/domains/marketing/server/support-contact-notify", () => ({
  sendSupportContactNotification: mocks.sendSupportContactNotification,
}));
vi.mock("@/shared/lib/supabase/supabase-server", () => ({
  getSupabaseAdmin: mocks.getSupabaseAdmin,
}));

import { POST } from "./route";

const sessionUser = {
  id: "user-1",
  email: "user@example.com",
  user_metadata: {},
  app_metadata: {},
};

describe("POST /api/marketing/contact", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue(sessionUser);
    mocks.insertSupportMessage.mockResolvedValue({ id: 1 });
    mocks.sendSupportContactNotification.mockResolvedValue(undefined);
    const uploadMocks = await import(
      "@/domains/marketing/server/support-contact-upload"
    );
    vi.mocked(uploadMocks.isAllowedSupportContactMime).mockReturnValue(true);
    vi.mocked(uploadMocks.uploadSupportContactFiles).mockResolvedValue([]);
  });

  test("returns 401 without session", async () => {
    mocks.getSessionUser.mockResolvedValue(null);
    const response = await POST(
      nextJsonRequest("/api/marketing/contact", "POST", {
        message: "I need help with my account settings.",
        locale: "en",
      }),
    );
    expect(response.status).toBe(401);
  });

  test("accepts valid message", async () => {
    const response = await POST(
      nextJsonRequest("/api/marketing/contact", "POST", {
        message: "I need help with my account settings.",
        locale: "en",
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.insertSupportMessage).toHaveBeenCalled();
    expect(mocks.sendSupportContactNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        messageId: 1,
        fromEmail: "user@example.com",
        message: "I need help with my account settings.",
        locale: "en",
      }),
    );
  });

  test("rejects short message", async () => {
    const response = await POST(
      nextJsonRequest("/api/marketing/contact", "POST", {
        message: "too short",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 401 when session has no email", async () => {
    mocks.getSessionUser.mockResolvedValue({
      ...sessionUser,
      email: "",
    });
    const response = await POST(
      nextJsonRequest("/api/marketing/contact", "POST", {
        message: "I need help with my account settings.",
      }),
    );
    expect(response.status).toBe(401);
  });

  test("rejects invalid JSON", async () => {
    const response = await POST(
      new Request("https://myplace.test/api/marketing/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
  });

  test("accepts multipart submission with attachments", async () => {
    const uploadMocks = await import(
      "@/domains/marketing/server/support-contact-upload"
    );
    vi.mocked(uploadMocks.uploadSupportContactFiles).mockResolvedValue([
      {
        object_path: "support/msg-1/a.png",
        original_filename: "a.png",
        content_type: "image/png",
        size_bytes: 5,
      },
    ]);
    mocks.getSupabaseAdmin.mockReturnValue({ storage: {} });

    const form = new FormData();
    form.append(
      "message",
      "Please help me update my business page settings and catalog.",
    );
    form.append(
      "files",
      new File(["hello"], "note.txt", { type: "text/plain" }),
    );

    const response = await POST(
      new Request("https://myplace.test/api/marketing/contact", {
        method: "POST",
        body: form,
      }),
    );
    expect(response.status).toBe(200);
    expect(mocks.patchSupportMessageAttachments).toHaveBeenCalled();
  });

  test("rejects multipart with too many files", async () => {
    const form = new FormData();
    form.append(
      "message",
      "Please help me update my business page settings and catalog.",
    );
    for (let i = 0; i < 6; i += 1) {
      form.append(
        "files",
        new File(["x"], `file-${i}.txt`, { type: "text/plain" }),
      );
    }

    const response = await POST(
      new Request("https://myplace.test/api/marketing/contact", {
        method: "POST",
        body: form,
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 503 when support_messages table is missing", async () => {
    mocks.insertSupportMessage.mockRejectedValue(
      new Error("relation support_messages does not exist"),
    );
    const response = await POST(
      nextJsonRequest("/api/marketing/contact", "POST", {
        message: "I need help with my account settings.",
      }),
    );
    expect(response.status).toBe(503);
  });

  test("rejects empty attachment files", async () => {
    const form = new FormData();
    form.append(
      "message",
      "Please help me update my business page settings and catalog.",
    );
    form.append("files", new File([], "empty.txt", { type: "text/plain" }));

    const response = await POST(
      new Request("https://myplace.test/api/marketing/contact", {
        method: "POST",
        body: form,
      }),
    );
    expect(response.status).toBe(400);
  });

  test("rejects oversized attachments", async () => {
    const form = new FormData();
    form.append(
      "message",
      "Please help me update my business page settings and catalog.",
    );
    form.append(
      "files",
      new File([new Uint8Array(11 * 1024 * 1024)], "big.bin", {
        type: "text/plain",
      }),
    );

    const response = await POST(
      new Request("https://myplace.test/api/marketing/contact", {
        method: "POST",
        body: form,
      }),
    );
    expect(response.status).toBe(400);
  });

  test("rejects disallowed attachment mime types", async () => {
    const uploadMocks = await import(
      "@/domains/marketing/server/support-contact-upload"
    );
    vi.mocked(uploadMocks.isAllowedSupportContactMime).mockReturnValue(false);

    const form = new FormData();
    form.append(
      "message",
      "Please help me update my business page settings and catalog.",
    );
    form.append(
      "files",
      new File(["x"], "virus.exe", { type: "application/octet-stream" }),
    );

    const response = await POST(
      new Request("https://myplace.test/api/marketing/contact", {
        method: "POST",
        body: form,
      }),
    );
    expect(response.status).toBe(400);
  });

  test("returns 503 when attachment upload has no supabase admin", async () => {
    const uploadMocks = await import(
      "@/domains/marketing/server/support-contact-upload"
    );
    vi.mocked(uploadMocks.isAllowedSupportContactMime).mockReturnValue(true);
    mocks.getSupabaseAdmin.mockReturnValue(null);
    const form = new FormData();
    form.append(
      "message",
      "Please help me update my business page settings and catalog.",
    );
    form.append(
      "files",
      new File(["hello"], "note.txt", { type: "text/plain" }),
    );

    const response = await POST(
      new Request("https://myplace.test/api/marketing/contact", {
        method: "POST",
        body: form,
      }),
    );
    expect(response.status).toBe(503);
  });

  test("returns 500 on unexpected persistence failure", async () => {
    mocks.insertSupportMessage.mockRejectedValue(new Error("network down"));
    const response = await POST(
      nextJsonRequest("/api/marketing/contact", "POST", {
        message: "I need help with my account settings.",
      }),
    );
    expect(response.status).toBe(500);
  });
});
