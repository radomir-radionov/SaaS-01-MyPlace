import { Buffer } from "node:buffer";

/** Thrown / returned when bytes are not a real JPEG/PNG/WebP(/GIF). */
export const INVALID_IMAGE_BYTES_ERROR = "INVALID_IMAGE_BYTES";

export const SAFE_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export type SafeImageMime = (typeof SAFE_IMAGE_MIME_TYPES)[number];

const EXT_BY_MIME: Record<SafeImageMime, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const DEFAULT_ALLOWED: readonly SafeImageMime[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function startsWith(buffer: Buffer, bytes: readonly number[]): boolean {
  if (buffer.length < bytes.length) return false;
  for (let i = 0; i < bytes.length; i += 1) {
    if (buffer[i] !== bytes[i]) return false;
  }
  return true;
}

/**
 * Detect image type from file magic bytes (not client Content-Type).
 * Rejects SVG/HTML/scripts that only claim to be images.
 */
export function sniffImageMime(buffer: Buffer): SafeImageMime | null {
  if (!buffer.length) return null;

  // JPEG: FF D8 FF
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return "image/jpeg";

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  ) {
    return "image/png";
  }

  // GIF87a / GIF89a
  if (
    startsWith(buffer, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) ||
    startsWith(buffer, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])
  ) {
    return "image/gif";
  }

  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    startsWith(buffer, [0x52, 0x49, 0x46, 0x46]) &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function normalizeClaimedMime(mime: string | null | undefined): string {
  return mime?.split(";")[0]?.trim().toLowerCase() ?? "";
}

export function extForSafeImageMime(mime: SafeImageMime): string {
  return EXT_BY_MIME[mime];
}

/**
 * Validate buffer is a real image and (optionally) matches claimed MIME.
 * Returns the sniffed MIME to use for storage — never trust the client type alone.
 */
export function assertSafeImageBuffer(
  buffer: Buffer,
  options: {
    readonly claimedMime?: string | null;
    readonly allowedMimes?: readonly SafeImageMime[];
  } = {},
): { readonly mime: SafeImageMime; readonly ext: string } {
  const sniffed = sniffImageMime(buffer);
  const allowed = options.allowedMimes ?? DEFAULT_ALLOWED;

  if (!sniffed || !allowed.includes(sniffed)) {
    throw new Error(INVALID_IMAGE_BYTES_ERROR);
  }

  const claimed = normalizeClaimedMime(options.claimedMime);
  if (
    claimed &&
    claimed !== "application/octet-stream" &&
    claimed !== sniffed &&
    // browsers sometimes send image/jpg
    !(claimed === "image/jpg" && sniffed === "image/jpeg")
  ) {
    throw new Error(INVALID_IMAGE_BYTES_ERROR);
  }

  return { mime: sniffed, ext: extForSafeImageMime(sniffed) };
}

/** PDF magic: %PDF */
export function isPdfBuffer(buffer: Buffer): boolean {
  return startsWith(buffer, [0x25, 0x50, 0x44, 0x46]);
}

/** ZIP / OOXML (.docx) magic: PK.. */
export function isZipBuffer(buffer: Buffer): boolean {
  return startsWith(buffer, [0x50, 0x4b, 0x03, 0x04]);
}

/** Legacy OLE Compound Document (.doc) magic. */
export function isOleCompoundBuffer(buffer: Buffer): boolean {
  return startsWith(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
}

/**
 * Reject obvious HTML/script text disguised as plain text attachments.
 * Allows UTF-8 text; blocks leading markup / script tags.
 */
export function isSafePlainTextBuffer(buffer: Buffer): boolean {
  if (!buffer.length) return false;
  const sample = buffer.subarray(0, Math.min(buffer.length, 512)).toString("utf8");
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(sample)) return false;
  const trimmed = sample.trimStart().toLowerCase();
  if (
    trimmed.startsWith("<!doctype") ||
    trimmed.startsWith("<html") ||
    trimmed.startsWith("<script") ||
    trimmed.startsWith("<?php") ||
    trimmed.startsWith("<%")
  ) {
    return false;
  }
  return true;
}

export const INVALID_ATTACHMENT_BYTES_ERROR = "INVALID_ATTACHMENT_BYTES";

/**
 * Validate support-contact attachment bytes against the claimed content type.
 */
export function assertSafeSupportAttachmentBuffer(
  buffer: Buffer,
  contentType: string,
): void {
  const mime = normalizeClaimedMime(contentType);

  if (
    mime === "image/jpeg" ||
    mime === "image/png" ||
    mime === "image/webp" ||
    mime === "image/gif"
  ) {
    assertSafeImageBuffer(buffer, {
      claimedMime: mime,
      allowedMimes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
    });
    return;
  }

  if (mime === "application/pdf") {
    if (!isPdfBuffer(buffer)) throw new Error(INVALID_ATTACHMENT_BYTES_ERROR);
    return;
  }

  if (mime === "text/plain") {
    if (!isSafePlainTextBuffer(buffer)) {
      throw new Error(INVALID_ATTACHMENT_BYTES_ERROR);
    }
    return;
  }

  if (
    mime ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    if (!isZipBuffer(buffer)) throw new Error(INVALID_ATTACHMENT_BYTES_ERROR);
    return;
  }

  if (mime === "application/msword") {
    // Legacy .doc is OLE; some exporters wrap as ZIP — accept either.
    if (!isOleCompoundBuffer(buffer) && !isZipBuffer(buffer)) {
      throw new Error(INVALID_ATTACHMENT_BYTES_ERROR);
    }
    return;
  }

  throw new Error(INVALID_ATTACHMENT_BYTES_ERROR);
}
