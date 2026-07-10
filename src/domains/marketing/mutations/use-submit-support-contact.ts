"use client";

import { useMutation } from "@tanstack/react-query";

import {
  SUPPORT_CONTACT_MAX_FILE_BYTES,
  SUPPORT_CONTACT_MAX_FILES,
  inferredSupportAttachmentMime,
  isSupportAttachmentContentTypeAllowed,
} from "@/domains/marketing/constants/support-contact-attachments";
import type { SupportContactSubmit } from "@/domains/marketing/schemas/contact";

type SubmitResponse = { ok: true; id: number };

export type SubmitSupportContactInput = SupportContactSubmit & {
  files?: File[];
};

/** Client-side attachment checks (mirrors `POST /api/marketing/contact`). */
export function validateSupportContactFiles(files: readonly File[]): string | null {
  if (files.length > SUPPORT_CONTACT_MAX_FILES) {
    return "tooManyFiles";
  }
  for (const file of files) {
    if (file.size === 0) return "emptyFile";
    if (file.size > SUPPORT_CONTACT_MAX_FILE_BYTES) return "fileTooLarge";
    const effective = inferredSupportAttachmentMime(file.name, file.type || "");
    if (!isSupportAttachmentContentTypeAllowed(effective)) return "typeNotAllowed";
  }
  return null;
}

export function useSubmitSupportContact() {
  return useMutation({
    mutationFn: async (input: SubmitSupportContactInput) => {
      const fileList = input.files ?? [];
      if (fileList.length > 0) {
        const form = new FormData();
        form.set("message", input.message);
        if (input.locale != null && input.locale !== "") {
          form.set("locale", input.locale);
        }
        if (input.turnstileToken) {
          form.set("turnstileToken", input.turnstileToken);
        }
        for (const f of fileList) {
          form.append("files", f);
        }

        const res = await fetch("/api/marketing/contact", {
          method: "POST",
          credentials: "include",
          body: form,
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
        } & Partial<SubmitResponse>;
        if (!res.ok) {
          throw new Error(data.error || "Failed to submit message");
        }
        return data as SubmitResponse;
      }

      const res = await fetch("/api/marketing/contact", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: input.message,
          ...(input.locale != null && input.locale !== ""
            ? { locale: input.locale }
            : {}),
          ...(input.turnstileToken
            ? { turnstileToken: input.turnstileToken }
            : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
      } & Partial<SubmitResponse>;
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit message");
      }
      return data as SubmitResponse;
    },
  });
}
