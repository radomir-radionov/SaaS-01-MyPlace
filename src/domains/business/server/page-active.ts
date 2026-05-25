import type { SubscriptionTier } from "@/domains/auth/schemas/user-profile";
import {
  isOwnerProTier,
  limitsForOwnerTier,
} from "@/domains/auth/owner-subscription-limits";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

/** Demo fallback when Supabase admin is unavailable. */
const demoPageActive = new Map<number, boolean>();

export function setDemoBusinessPageActive(
  businessId: number,
  active: boolean,
): void {
  demoPageActive.set(businessId, active);
}

export async function isBusinessPageActive(
  businessId: number,
): Promise<boolean> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoPageActive.get(businessId) ?? true;
  }
  const { data, error } = await sb
    .from("businesses")
    .select("page_active")
    .eq("id", businessId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const row = data as { page_active: boolean } | null;
  return row?.page_active ?? true;
}

export async function countActivePagesOwnedByUser(
  userId: string,
): Promise<number> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const { listBusinessesOwnedByUser } = await import("./ownership");
    const owned = await listBusinessesOwnedByUser(userId);
    return owned.filter((row) => row.pageActive).length;
  }
  const { count, error } = await sb
    .from("businesses")
    .select("*", { count: "exact", head: true })
    .eq("owner_user_id", userId)
    .eq("page_active", true);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

async function listOwnedBusinessIds(userId: string): Promise<number[]> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const { listBusinessesOwnedByUser } = await import("./ownership");
    const owned = await listBusinessesOwnedByUser(userId);
    return owned.map((row) => row.businessId);
  }
  const { data, error } = await sb
    .from("businesses")
    .select("id")
    .eq("owner_user_id", userId)
    .order("id", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data ?? []) as { id: number }[]).map((row) => row.id);
}

async function setPageActiveFlags(
  businessIds: number[],
  active: boolean,
): Promise<void> {
  if (businessIds.length === 0) return;
  const sb = getSupabaseAdmin();
  if (!sb) {
    for (const id of businessIds) {
      demoPageActive.set(id, active);
    }
    return;
  }
  const { error } = await sb
    .from("businesses")
    .update({ page_active: active })
    .in("id", businessIds);
  if (error) throw new Error(error.message);
}

/** Keep a single active page on free tier (lowest id wins). */
export async function enforceSingleActivePageForFreeTier(
  userId: string,
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const { listBusinessesOwnedByUser } = await import("./ownership");
    const owned = await listBusinessesOwnedByUser(userId);
    if (owned.length <= 1) return;
    const keepId =
      owned.find((row) => row.pageActive)?.businessId ?? owned[0]!.businessId;
    for (const row of owned) {
      setDemoBusinessPageActive(row.businessId, row.businessId === keepId);
    }
    return;
  }

  const { data, error } = await sb
    .from("businesses")
    .select("id, page_active")
    .eq("owner_user_id", userId)
    .order("id", { ascending: true });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as { id: number; page_active: boolean }[];
  if (rows.length <= 1) return;

  const activeRows = rows.filter((row) => row.page_active);
  const keepId =
    activeRows.length > 0 ? activeRows[0]!.id : rows[0]!.id;
  const deactivateIds = rows
    .filter((row) => row.id !== keepId && row.page_active)
    .map((row) => row.id);
  await setPageActiveFlags(deactivateIds, false);
}

/** Restore active flags up to the plan page cap when upgrading. */
export async function syncActivePagesForSubscriptionTier(
  userId: string,
  tier: SubscriptionTier,
): Promise<void> {
  if (!isOwnerProTier(tier)) {
    await enforceSingleActivePageForFreeTier(userId);
    return;
  }

  const maxActive = limitsForOwnerTier(tier).maxBusinesses;
  const ids = await listOwnedBusinessIds(userId);
  if (ids.length === 0) return;

  const sb = getSupabaseAdmin();
  if (!sb) {
    ids.forEach((id, index) => {
      setDemoBusinessPageActive(id, index < maxActive);
    });
    return;
  }

  const toActivate = ids.slice(0, maxActive);
  const toDeactivate = ids.slice(maxActive);
  await Promise.all([
    setPageActiveFlags(toActivate, true),
    toDeactivate.length > 0
      ? setPageActiveFlags(toDeactivate, false)
      : Promise.resolve(),
  ]);
}

export type ActivateOwnerPageResult =
  | { ok: true }
  | { ok: false; reason: "not_found" | "not_owner" | "plan_allows_one" };

/** Mark one owned page active and deactivate siblings when the plan allows only one. */
export async function activateOwnerPage(
  businessId: number,
  userId: string,
  tier: SubscriptionTier,
): Promise<ActivateOwnerPageResult> {
  const { isBusinessOwnedByUser } = await import("./ownership");
  const owns = await isBusinessOwnedByUser(businessId, userId);
  if (!owns) {
    return { ok: false, reason: "not_owner" };
  }

  if (!isOwnerProTier(tier)) {
    const ownedIds = await listOwnedBusinessIds(userId);
    if (!ownedIds.includes(businessId)) {
      return { ok: false, reason: "not_found" };
    }
    await setPageActiveFlags(ownedIds.filter((id) => id !== businessId), false);
    await setPageActiveFlags([businessId], true);
    return { ok: true };
  }

  const maxActive = limitsForOwnerTier(tier).maxBusinesses;
  const activeCount = await countActivePagesOwnedByUser(userId);
  const alreadyActive = await isBusinessPageActive(businessId);
  if (!alreadyActive && activeCount >= maxActive) {
    return { ok: false, reason: "plan_allows_one" };
  }
  await setPageActiveFlags([businessId], true);
  return { ok: true };
}
