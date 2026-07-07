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

export type ActivateOwnerPageResult =
  | { ok: true }
  | { ok: false; reason: "not_found" | "not_owner" };

/** Mark one owned page active. Other pages stay as-is. */
export async function activateOwnerPage(
  businessId: number,
  userId: string,
): Promise<ActivateOwnerPageResult> {
  const { isBusinessOwnedByUser } = await import("./ownership");
  const owns = await isBusinessOwnedByUser(businessId, userId);
  if (!owns) {
    return { ok: false, reason: "not_owner" };
  }

  const ownedIds = await listOwnedBusinessIds(userId);
  if (!ownedIds.includes(businessId)) {
    return { ok: false, reason: "not_found" };
  }

  await setPageActiveFlags([businessId], true);
  return { ok: true };
}
