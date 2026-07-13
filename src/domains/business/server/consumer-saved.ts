import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";
import {
  filterCatalogItemKeysForOwner,
  filterFollowedSlugsForOwner,
  getOwnedBusinessIdsForUser,
  getOwnedBusinessSlugsForUser,
} from "@/domains/business/server/consumer-ownership";

export const CONSUMER_SAVED_UNAVAILABLE = "CONSUMER_SAVED_UNAVAILABLE";

const MAX_ITEMS = 500;

function isTableUnavailable(error: { code?: string; message?: string }): boolean {
  const message = error.message ?? "";
  const code = error.code ?? "";
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    message.includes("Could not find the table") ||
    message.includes("schema cache") ||
    message.toLowerCase().includes("permission denied")
  );
}

function assertAvailable(error: { code?: string; message?: string }): void {
  if (isTableUnavailable(error)) {
    throw new Error(CONSUMER_SAVED_UNAVAILABLE);
  }
}

function limitKeys(keys: readonly string[]): string[] {
  return [...keys].slice(0, MAX_ITEMS);
}

export async function listUserFavoriteKeys(userId: string): Promise<string[]> {
  const sb = getSupabaseAdmin();
  if (!sb) return [];

  const { data, error } = await sb
    .from("user_consumer_favorites")
    .select("item_key, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(MAX_ITEMS);

  if (error) {
    if (isTableUnavailable(error)) return [];
    throw error;
  }

  const ownedBusinessIds = await getOwnedBusinessIdsForUser(userId);
  return filterCatalogItemKeysForOwner(
    (data ?? []).map((row) => row.item_key),
    ownedBusinessIds,
  );
}

export async function replaceUserFavoriteKeys(
  userId: string,
  keys: readonly string[],
): Promise<string[]> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error(CONSUMER_SAVED_UNAVAILABLE);

  const ownedBusinessIds = await getOwnedBusinessIdsForUser(userId);
  const nextKeys = limitKeys(
    filterCatalogItemKeysForOwner(keys, ownedBusinessIds),
  );

  const { error: deleteError } = await sb
    .from("user_consumer_favorites")
    .delete()
    .eq("user_id", userId);
  if (deleteError) {
    assertAvailable(deleteError);
    throw deleteError;
  }

  if (nextKeys.length === 0) return [];

  const rows = nextKeys.map((itemKey) => ({
    user_id: userId,
    item_key: itemKey,
  }));
  const { error: insertError } = await sb
    .from("user_consumer_favorites")
    .insert(rows);
  if (insertError) {
    assertAvailable(insertError);
    throw insertError;
  }

  return nextKeys;
}

export async function listUserRequestKeys(userId: string): Promise<string[]> {
  const sb = getSupabaseAdmin();
  if (!sb) return [];

  const { data, error } = await sb
    .from("user_consumer_requests")
    .select("item_key, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(MAX_ITEMS);

  if (error) {
    if (isTableUnavailable(error)) return [];
    throw error;
  }

  const ownedBusinessIds = await getOwnedBusinessIdsForUser(userId);
  return filterCatalogItemKeysForOwner(
    (data ?? []).map((row) => row.item_key),
    ownedBusinessIds,
  );
}

export async function getUserActiveRequestKey(
  userId: string,
): Promise<string | null> {
  const sb = getSupabaseAdmin();
  if (!sb) return null;

  const { data, error } = await sb
    .from("user_consumer_active_request")
    .select("item_key")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    if (isTableUnavailable(error)) return null;
    throw error;
  }

  const itemKey = data?.item_key ?? null;
  if (itemKey == null) return null;

  const ownedBusinessIds = await getOwnedBusinessIdsForUser(userId);
  const [allowed] = filterCatalogItemKeysForOwner([itemKey], ownedBusinessIds);
  return allowed ?? null;
}

export async function replaceUserRequestKeys(
  userId: string,
  keys: readonly string[],
  activeItemKey: string | null,
): Promise<{ keys: string[]; activeItemKey: string | null }> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error(CONSUMER_SAVED_UNAVAILABLE);

  const ownedBusinessIds = await getOwnedBusinessIdsForUser(userId);
  const nextKeys = limitKeys(
    filterCatalogItemKeysForOwner(keys, ownedBusinessIds),
  );
  const nextActive =
    activeItemKey != null && nextKeys.includes(activeItemKey)
      ? activeItemKey
      : null;

  const { error: deleteError } = await sb
    .from("user_consumer_requests")
    .delete()
    .eq("user_id", userId);
  if (deleteError) {
    assertAvailable(deleteError);
    throw deleteError;
  }

  if (nextKeys.length > 0) {
    const rows = nextKeys.map((itemKey) => ({
      user_id: userId,
      item_key: itemKey,
    }));
    const { error: insertError } = await sb
      .from("user_consumer_requests")
      .insert(rows);
    if (insertError) {
      assertAvailable(insertError);
      throw insertError;
    }
  }

  const { error: activeError } = await sb
    .from("user_consumer_active_request")
    .upsert(
      {
        user_id: userId,
        item_key: nextActive,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
  if (activeError) {
    assertAvailable(activeError);
    throw activeError;
  }

  return { keys: nextKeys, activeItemKey: nextActive };
}

export async function listUserFollowedSlugs(userId: string): Promise<string[]> {
  const sb = getSupabaseAdmin();
  if (!sb) return [];

  const { data, error } = await sb
    .from("user_consumer_follows")
    .select("business_slug, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(MAX_ITEMS);

  if (error) {
    if (isTableUnavailable(error)) return [];
    throw error;
  }

  const ownedSlugs = await getOwnedBusinessSlugsForUser(userId);
  return filterFollowedSlugsForOwner(
    (data ?? []).map((row) => row.business_slug),
    ownedSlugs,
  );
}

export async function replaceUserFollowedSlugs(
  userId: string,
  slugs: readonly string[],
): Promise<string[]> {
  const sb = getSupabaseAdmin();
  if (!sb) throw new Error(CONSUMER_SAVED_UNAVAILABLE);

  const ownedSlugs = await getOwnedBusinessSlugsForUser(userId);
  const nextSlugs = limitKeys(
    filterFollowedSlugsForOwner([...new Set(slugs)], ownedSlugs),
  );

  const { error: deleteError } = await sb
    .from("user_consumer_follows")
    .delete()
    .eq("user_id", userId);
  if (deleteError) {
    assertAvailable(deleteError);
    throw deleteError;
  }

  if (nextSlugs.length === 0) return [];

  const rows = nextSlugs.map((businessSlug) => ({
    user_id: userId,
    business_slug: businessSlug,
  }));
  const { error: insertError } = await sb
    .from("user_consumer_follows")
    .insert(rows);
  if (insertError) {
    assertAvailable(insertError);
    throw insertError;
  }

  return nextSlugs;
}

export async function resetUserConsumerSavedState(userId: string): Promise<void> {
  try {
    await Promise.all([
      replaceUserFavoriteKeys(userId, []),
      replaceUserRequestKeys(userId, [], null),
      replaceUserFollowedSlugs(userId, []),
    ]);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === CONSUMER_SAVED_UNAVAILABLE
    ) {
      return;
    }
    throw error;
  }
}
