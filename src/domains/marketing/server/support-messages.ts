import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

import type { SupportContactBody } from "@/domains/marketing/schemas/contact";

export type InsertSupportMessageInput = SupportContactBody & {
  userId?: string | null;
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
    })
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message || "Failed to save message");
  }

  return { id: data.id as number };
}
