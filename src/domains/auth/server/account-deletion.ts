import type { SupabaseClient } from "@supabase/supabase-js";

import { AVATAR_STORAGE_BUCKET } from "@/domains/auth/profile-metadata-keys";
import { BUSINESS_PORTFOLIO_IMAGE_BUCKET } from "@/domains/business/portfolio-image-constants";
import { REVIEW_IMAGE_BUCKET } from "@/domains/business/review-image-constants";
import { CONVERSATION_IMAGE_BUCKET } from "@/domains/chat/image-constants";
import { SUPPORT_CONTACT_UPLOAD_BUCKET } from "@/domains/marketing/server/support-contact-upload";

type StorageListEntry = Readonly<{ name?: string | null }>;

async function assertNoError(
  error: { message?: string } | null,
  context: string,
): Promise<void> {
  if (error) {
    throw new Error(error.message || context);
  }
}

async function listStorageObjectNames(
  supabase: SupabaseClient,
  bucket: string,
  prefix: string,
): Promise<string[]> {
  const { data, error } = await supabase.storage.from(bucket).list(prefix);
  await assertNoError(error, `Failed to list ${bucket}/${prefix}`);
  const entries = (data as StorageListEntry[] | null) ?? [];
  return entries
    .map((entry) => entry.name?.trim())
    .filter((name): name is string => Boolean(name));
}

async function removeStoragePrefix(
  supabase: SupabaseClient,
  bucket: string,
  prefix: string,
): Promise<void> {
  const names = await listStorageObjectNames(supabase, bucket, prefix);
  if (names.length === 0) return;
  const paths = names.map((name) => `${prefix}/${name}`);
  const { error } = await supabase.storage.from(bucket).remove(paths);
  await assertNoError(error, `Failed to remove objects from ${bucket}`);
}

/**
 * Removes user-owned app data and storage objects that would otherwise survive
 * `auth.admin.deleteUser` (SET NULL FKs, Storage files). Call before deleting
 * the auth user. Owned businesses are deleted here so public catalog rows
 * disappear even if the DB still uses ON DELETE SET NULL for owner_user_id.
 */
export async function deleteAccountRelatedData(
  supabase: SupabaseClient,
  userId: string,
): Promise<void> {
  const { data: ownedBusinesses, error: businessesError } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_user_id", userId);
  await assertNoError(businessesError, "Failed to load owned businesses");
  const businessIds = ((ownedBusinesses as { id: number }[] | null) ?? []).map(
    (row) => row.id,
  );

  const { data: conversations, error: conversationsError } = await supabase
    .from("business_conversations")
    .select("id")
    .or(`client_user_id.eq.${userId},owner_user_id.eq.${userId}`);
  await assertNoError(conversationsError, "Failed to load conversations");
  const conversationIds = (
    (conversations as { id: string }[] | null) ?? []
  ).map((row) => row.id);

  const { data: supportMessages, error: supportSelectError } = await supabase
    .from("support_messages")
    .select("id")
    .eq("user_id", userId);
  await assertNoError(supportSelectError, "Failed to load support messages");
  const supportMessageIds = (
    (supportMessages as { id: number }[] | null) ?? []
  ).map((row) => row.id);

  await removeStoragePrefix(supabase, AVATAR_STORAGE_BUCKET, userId);

  for (const businessId of businessIds) {
    const prefix = String(businessId);
    await removeStoragePrefix(
      supabase,
      BUSINESS_PORTFOLIO_IMAGE_BUCKET,
      prefix,
    );
    await removeStoragePrefix(supabase, REVIEW_IMAGE_BUCKET, prefix);
  }

  for (const conversationId of conversationIds) {
    await removeStoragePrefix(
      supabase,
      CONVERSATION_IMAGE_BUCKET,
      conversationId,
    );
  }

  for (const messageId of supportMessageIds) {
    await removeStoragePrefix(
      supabase,
      SUPPORT_CONTACT_UPLOAD_BUCKET,
      String(messageId),
    );
  }

  const { error: supportDeleteError } = await supabase
    .from("support_messages")
    .delete()
    .eq("user_id", userId);
  await assertNoError(supportDeleteError, "Failed to delete support messages");

  const { error: reviewsDeleteError } = await supabase
    .from("reviews")
    .delete()
    .eq("author_user_id", userId);
  await assertNoError(reviewsDeleteError, "Failed to delete authored reviews");

  const { error: businessesDeleteError } = await supabase
    .from("businesses")
    .delete()
    .eq("owner_user_id", userId);
  await assertNoError(businessesDeleteError, "Failed to delete owned businesses");
}
