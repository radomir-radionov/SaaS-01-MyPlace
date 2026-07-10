import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

import type { SupportContactBody } from "@/domains/marketing/schemas/contact";
import type { ContentReportContext } from "@/domains/marketing/schemas/report";
import type {
  SupportMessageDto,
  SupportMessagesListQuery,
} from "@/domains/marketing/schemas/support-messages";

import type { SupportContactAttachmentStored } from "@/domains/marketing/server/support-contact-upload";

export type SupportMessageCategory = "contact" | "report";

export type InsertSupportMessageInput = SupportContactBody & {
  userId?: string | null;
  category?: SupportMessageCategory;
  reportContext?: ContentReportContext | null;
};

type SupportMessageRow = {
  id: number;
  email: string;
  message: string;
  user_id: string | null;
  locale: string | null;
  category: string;
  report_context: unknown | null;
  attachments: unknown;
  created_at: string;
  read_at: string | null;
};

const SUPPORT_MESSAGE_SELECT =
  "id, email, message, user_id, locale, category, report_context, attachments, created_at, read_at";

function mapSupportMessageRow(row: SupportMessageRow): SupportMessageDto {
  return {
    id: row.id,
    email: row.email,
    message: row.message,
    userId: row.user_id,
    locale: row.locale,
    category: row.category,
    reportContext: row.report_context,
    attachments: row.attachments ?? [],
    createdAt: row.created_at,
    readAt: row.read_at,
  };
}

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

export async function listSupportMessages(
  query: Partial<SupportMessagesListQuery> = {},
): Promise<SupportMessageDto[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new Error("support_messages table is not available");
  }

  const limit = query.limit ?? 50;

  let builder = supabase
    .from("support_messages")
    .select(SUPPORT_MESSAGE_SELECT)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (query.category) {
    builder = builder.eq("category", query.category);
  }
  if (query.unreadOnly) {
    builder = builder.is("read_at", null);
  }

  const { data, error } = await builder;
  if (error) {
    throw new Error(error.message || "Failed to list support messages");
  }

  return ((data ?? []) as SupportMessageRow[]).map(mapSupportMessageRow);
}

export async function getSupportMessageById(
  id: number,
): Promise<SupportMessageDto | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new Error("support_messages table is not available");
  }

  const { data, error } = await supabase
    .from("support_messages")
    .select(SUPPORT_MESSAGE_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load support message");
  }
  if (!data) return null;

  return mapSupportMessageRow(data as SupportMessageRow);
}

export async function markSupportMessageRead(
  id: number,
): Promise<SupportMessageDto | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    throw new Error("support_messages table is not available");
  }

  const { data, error } = await supabase
    .from("support_messages")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .select(SUPPORT_MESSAGE_SELECT)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to mark support message read");
  }
  if (!data) return null;

  return mapSupportMessageRow(data as SupportMessageRow);
}
