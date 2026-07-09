import { afterEach, describe, expect, test, vi } from "vitest";

import {
  DEFAULT_SUPPORT_CONTACT_TO_EMAIL,
  buildContentReportEmailText,
  buildSupportContactEmailText,
  getSupportContactToEmail,
  sendContentReportNotification,
  sendSupportContactNotification,
} from "./support-contact-notify";

describe("support-contact-notify", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  test("defaults recipient to project owner email", () => {
    vi.stubEnv("SUPPORT_CONTACT_TO_EMAIL", "");
    expect(getSupportContactToEmail()).toBe(DEFAULT_SUPPORT_CONTACT_TO_EMAIL);
  });

  test("builds a readable notification body", () => {
    const text = buildSupportContactEmailText({
      messageId: 42,
      fromEmail: "user@example.com",
      message: "Hello from the contact form.",
      locale: "en",
      attachments: [
        {
          original_filename: "note.txt",
          content_type: "text/plain",
          size_bytes: 12,
        },
      ],
    });

    expect(text).toContain("Message ID: 42");
    expect(text).toContain("From: user@example.com");
    expect(text).toContain("Hello from the contact form.");
    expect(text).toContain("note.txt");
  });

  test("sends email through Resend when configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("SUPPORT_CONTACT_TO_EMAIL", "radomir.radionov26@gmail.com");

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ id: "email-1" }), { status: 200 }),
    );

    await sendSupportContactNotification({
      messageId: 7,
      fromEmail: "user@example.com",
      message: "Need help with ads.",
      locale: "ru",
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [, init] = fetchMock.mock.calls[0] ?? [];
    expect(init?.method).toBe("POST");
    const body = JSON.parse(String(init?.body));
    expect(body.to).toEqual(["radomir.radionov26@gmail.com"]);
    expect(body.reply_to).toBe("user@example.com");
    expect(body.subject).toBe("MyPlace contact #7");
  });

  test("skips Resend when API key is missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const fetchMock = vi.spyOn(globalThis, "fetch");

    await sendSupportContactNotification({
      messageId: 1,
      fromEmail: "user@example.com",
      message: "Hello",
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("builds content report notification body", () => {
    const text = buildContentReportEmailText({
      messageId: 99,
      fromEmail: "reporter@example.com",
      message: "Reported spam profile",
      locale: "ru",
    });

    expect(text).toContain("content report");
    expect(text).toContain("Message ID: 99");
    expect(text).toContain("reporter@example.com");
  });

  test("sends content report email when configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ id: "email-2" }), { status: 200 }),
    );

    await sendContentReportNotification({
      messageId: 42,
      fromEmail: "reporter@example.com",
      message: "formatted report",
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.subject).toBe("MyPlace report #42");
  });
});
