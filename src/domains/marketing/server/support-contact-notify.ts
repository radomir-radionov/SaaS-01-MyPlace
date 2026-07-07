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
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.warn(
      "[marketing/contact] RESEND_API_KEY is not set; message saved without email notification.",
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
      reply_to: input.fromEmail,
      subject: `MyPlace contact #${input.messageId}`,
      text: buildSupportContactEmailText(input),
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Resend API error (${response.status})${detail ? `: ${detail}` : ""}`,
    );
  }
}
