import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

import type { SupportContactBody } from "@/domains/marketing/schemas/contact";
import type { ContentReportContext } from "@/domains/marketing/schemas/report";

import type { SupportContactAttachmentStored } from "@/domains/marketing/server/support-contact-upload";

export type SupportMessageCategory = "contact" | "report";

export type InsertSupportMessageInput = SupportContactBody & {
  userId?: string | null;
  category?: SupportMessageCategory;
  reportContext?: ContentReportContext | null;
};

export async function insertSupportMessage(
  input: InsertSupportMessageInput,
): Promise<{ id: number }> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new Error("support_messages table is not available");
  }
  const { data, error } = await supabase
    .from("support_messages")
    .insert({
      email: input.email,
      message: input.message,
      user_id: input.userId ?? null,
      locale: input.locale ?? null,
      category: input.category ?? "contact",
      report_context: input.reportContext ?? null,
    })
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message || "Failed to save message");
  }

  return { id: data.id as number };
}

export async function patchSupportMessageAttachments(
  messageId: number,
  attachments: readonly SupportContactAttachmentStored[],
): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new Error("support_messages table is not available");
  }
  const { error } = await supabase
    .from("support_messages")
    .update({ attachments })
    .eq("id", messageId);

  if (error) {
    throw new Error(error.message || "Failed to save attachment metadata");
  }
}
