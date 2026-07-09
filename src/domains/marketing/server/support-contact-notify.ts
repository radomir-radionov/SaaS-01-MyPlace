import type { SupportContactAttachmentStored } from "@/domains/marketing/server/support-contact-upload";

export const DEFAULT_SUPPORT_CONTACT_TO_EMAIL =
  "radomir.radionov26@gmail.com";

const DEFAULT_SUPPORT_CONTACT_FROM_EMAIL = "MyPlace <onboarding@resend.dev>";

export type SupportContactNotificationInput = Readonly<{
  messageId: number;
  fromEmail: string;
  message: string;
  locale?: string | null;
  attachments?: readonly Pick<
    SupportContactAttachmentStored,
    "original_filename" | "content_type" | "size_bytes"
  >[];
}>;

export function getSupportContactToEmail(): string {
  const configured = process.env.SUPPORT_CONTACT_TO_EMAIL?.trim();
  return configured && configured.includes("@")
    ? configured
    : DEFAULT_SUPPORT_CONTACT_TO_EMAIL;
}

export function getSupportContactFromEmail(): string {
  const configured = process.env.SUPPORT_CONTACT_FROM_EMAIL?.trim();
  return configured && configured.includes("@")
    ? configured
    : DEFAULT_SUPPORT_CONTACT_FROM_EMAIL;
}

export function isSupportContactEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function formatAttachmentLines(
  attachments: SupportContactNotificationInput["attachments"],
): string {
  if (!attachments || attachments.length === 0) return "None";

  return attachments
    .map(
      (file) =>
        `- ${file.original_filename} (${file.content_type}, ${file.size_bytes} bytes)`,
    )
    .join("\n");
}

export function buildSupportContactEmailText(
  input: SupportContactNotificationInput,
): string {
  return [
    "New MyPlace contact form message",
    "",
    `Message ID: ${input.messageId}`,
    `From: ${input.fromEmail}`,
    `Locale: ${input.locale?.trim() || "—"}`,
    "",
    "Message:",
    input.message,
    "",
    "Attachments:",
    formatAttachmentLines(input.attachments),
  ].join("\n");
}

export async function sendSupportContactNotification(
  input: SupportContactNotificationInput,
): Promise<void> {
  await sendOperatorEmail({
    subject: `MyPlace contact #${input.messageId}`,
    replyTo: input.fromEmail,
    text: buildSupportContactEmailText(input),
    logContext: "marketing/contact",
  });
}

export type OperatorEmailInput = Readonly<{
  subject: string;
  text: string;
  replyTo?: string;
  logContext: string;
}>;

export async function sendOperatorEmail(input: OperatorEmailInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.warn(
      `[${input.logContext}] RESEND_API_KEY is not set; notification skipped.`,
    );
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: getSupportContactFromEmail(),
      to: [getSupportContactToEmail()],
      ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      subject: input.subject,
      text: input.text,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Resend API error (${response.status})${detail ? `: ${detail}` : ""}`,
    );
  }
}

export type ContentReportNotificationInput = Readonly<{
  messageId: number;
  fromEmail: string;
  message: string;
  locale?: string | null;
}>;

export function buildContentReportEmailText(
  input: ContentReportNotificationInput,
): string {
  return [
    "New MyPlace content report",
    "",
    `Message ID: ${input.messageId}`,
    `Reporter: ${input.fromEmail}`,
    `Locale: ${input.locale?.trim() || "—"}`,
    "",
    "Report:",
    input.message,
  ].join("\n");
}

export async function sendContentReportNotification(
  input: ContentReportNotificationInput,
): Promise<void> {
  await sendOperatorEmail({
    subject: `MyPlace report #${input.messageId}`,
    replyTo: input.fromEmail,
    text: buildContentReportEmailText(input),
    logContext: "marketing/report",
  });
}
