import type { SupabaseClient } from "@supabase/supabase-js";

import {
  isSupportAttachmentContentTypeAllowed,
  normalizeSupportAttachmentMime,
} from "@/domains/marketing/constants/support-contact-attachments";

export const SUPPORT_CONTACT_UPLOAD_BUCKET = "support-contact-uploads";

export type SupportContactAttachmentStored = Readonly<{
  object_path: string;
  original_filename: string;
  content_type: string;
  size_bytes: number;
}>;

export function isAllowedSupportContactMime(mime: string): boolean {
  return isSupportAttachmentContentTypeAllowed(mime);
}

/**
 * Keeps basename only and strips risky characters for storage paths.
 */
export function sanitizeSupportContactFileName(original: string): string {
  const base = original.replace(/\\/g, "/").split("/").pop() ?? "file";
  const stripped = base.replace(/^\.+/, "").replace(/[\x00-\x1f\\/]/g, "_");
  const cleaned = stripped.slice(0, 180);
  return cleaned.length > 0 ? cleaned : "file";
}

export type SupportContactValidatedFile = Readonly<{
  buffer: Buffer;
  originalFilename: string;
  contentType: string;
  size: number;
}>;

export async function uploadSupportContactFiles(
  supabase: SupabaseClient,
  messageId: number,
  files: readonly SupportContactValidatedFile[],
): Promise<SupportContactAttachmentStored[]> {
  if (files.length === 0) return [];

  const stored: SupportContactAttachmentStored[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i]!;
    const safeName = sanitizeSupportContactFileName(file.originalFilename);
    const objectPath = `${messageId}/${i}-${safeName}`;
    const contentType =
      normalizeSupportAttachmentMime(file.contentType) || "application/octet-stream";

    const { error } = await supabase.storage
      .from(SUPPORT_CONTACT_UPLOAD_BUCKET)
      .upload(objectPath, file.buffer, {
        contentType,
        upsert: false,
      });

    if (error) {
      throw new Error(error.message || "Failed to upload attachment");
    }

    stored.push({
      object_path: objectPath,
      original_filename: file.originalFilename.slice(0, 500),
      content_type: contentType,
      size_bytes: file.size,
    });
  }

  return stored;
}
