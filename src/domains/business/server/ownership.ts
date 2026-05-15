import type { MyBusinessRow } from "@/domains/business/schemas/owned-business";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

/** Demo: business id → owner user id */
const demoBusinessOwners = new Map<number, string>();

export function setDemoBusinessOwner(businessId: number, userId: string): void {
  demoBusinessOwners.set(businessId, userId);
}

export async function getBusinessOwnerUserId(
  businessId: number,
): Promise<string | null> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    return demoBusinessOwners.get(businessId) ?? null;
  }
  const { data, error } = await sb
    .from("businesses")
    .select("owner_user_id")
    .eq("id", businessId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const row = data as { owner_user_id: string | null } | null;
  return row?.owner_user_id ?? null;
}

export async function isBusinessOwnedByUser(
  businessId: number,
  userId: string,
): Promise<boolean> {
  const ownerId = await getBusinessOwnerUserId(businessId);
  return ownerId === userId;
}

export async function setBusinessOwner(
  businessId: number,
  userId: string,
): Promise<void> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    demoBusinessOwners.set(businessId, userId);
    return;
  }
  const { error } = await sb
    .from("businesses")
    .update({ owner_user_id: userId })
    .eq("id", businessId);
  if (error) throw new Error(error.message);
}

export async function listBusinessesOwnedByUser(
  userId: string,
): Promise<MyBusinessRow[]> {
  const sb = getSupabaseAdmin();
  if (!sb) {
    const { getBusinessById } = await import("./index");
    const out: MyBusinessRow[] = [];
    for (const [businessId, ownerId] of demoBusinessOwners) {
      if (ownerId !== userId) continue;
      const b = await getBusinessById(businessId);
      if (b) {
        out.push({
          businessId: b.id,
          slug: b.slug,
          name: b.name,
        });
      }
    }
    return out;
  }
  const { data, error } = await sb
    .from("businesses")
    .select("id, slug, name")
    .eq("owner_user_id", userId)
    .order("id", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data ?? []) as { id: number; slug: string; name: string }[]).map(
    (row) => ({
      businessId: row.id,
      slug: row.slug,
      name: row.name,
    }),
  );
}
