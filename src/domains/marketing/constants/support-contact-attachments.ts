/** Shared validation for `/api/marketing/contact` file attachments (no server-only imports). */

export const SUPPORT_CONTACT_MAX_FILES = 5;

export const SUPPORT_CONTACT_MAX_FILE_BYTES = 10 * 1024 * 1024;

const ALLOWED_ATTACHMENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export function normalizeSupportAttachmentMime(mime: string): string {
  return mime.split(";")[0]?.trim().toLowerCase() ?? "";
}

/**
 * Prefer the browser-reported MIME; when missing or generic, infer from extension
 * so drag-and-drop and some mobile pickers still work.
 */
export function inferredSupportAttachmentMime(
  filename: string,
  reportedMime: string,
): string {
  const trimmed = normalizeSupportAttachmentMime(reportedMime);
  if (trimmed && trimmed !== "application/octet-stream") return trimmed;

  const ext =
    filename.includes(".") ?
      filename.split(".").pop()?.toLowerCase() ?? ""
    : "";

  switch (ext) {
    case "pdf":
      return "application/pdf";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "gif":
      return "image/gif";
    case "webp":
      return "image/webp";
    case "txt":
      return "text/plain";
    case "doc":
      return "application/msword";
    case "docx":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    default:
      return trimmed || "application/octet-stream";
  }
}

export function isSupportAttachmentContentTypeAllowed(mime: string): boolean {
  return ALLOWED_ATTACHMENT_TYPES.has(normalizeSupportAttachmentMime(mime));
}
