import type { MyBusinessRow } from "@/domains/business/schemas/owned-business";
import {
  isSharedDemoPageSlug,
  SHARED_DEMO_SLUGS,
} from "@/domains/business/demo-pages";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

export { isSharedDemoPageSlug, SHARED_DEMO_SLUGS };

/** @deprecated Use SHARED_DEMO_SLUGS — kept for legacy claim route checks. */
export const CLAIMABLE_DEMO_SLUG = "demo-salon";

export async function isSharedDemoBusiness(businessId: number): Promise<boolean> {
  const { getBusinessById } = await import("./index");
  const business = await getBusinessById(businessId);
  return business != null && isSharedDemoPageSlug(business.slug);
}

/** Demo: business id → owner user id */
const demoBusinessOwners = new Map<number, string>();

export function setDemoBusinessOwner(businessId: number, userId: string): void {
  demoBusinessOwners.set(businessId, userId);
}

export function removeDemoBusinessOwner(businessId: number): void {
  demoBusinessOwners.delete(businessId);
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
  if (await isSharedDemoBusiness(businessId)) return false;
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

export type DemoPageClaimStatus = "available" | "owned_by_you" | "taken";

export async function getDemoPageClaimStatus(
  _userId: string,
): Promise<DemoPageClaimStatus> {
  return "available";
}

export type ClaimDemoResult =
  | { ok: true; businessId: number; alreadyOwned: boolean }
  | { ok: false; reason: "not_found" | "not_claimable" | "already_owned" };

export async function claimDemoBusinessIfUnowned(
  slug: string,
  _userId: string,
): Promise<ClaimDemoResult> {
  if (!isSharedDemoPageSlug(slug)) {
    return { ok: false, reason: "not_claimable" };
  }
  return { ok: false, reason: "not_claimable" };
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
      if (b && !isSharedDemoPageSlug(b.slug)) {
        const { isBusinessPageActive } = await import("./page-active");
        out.push({
          businessId: b.id,
          slug: b.slug,
          name: b.name,
          pageActive: await isBusinessPageActive(b.id),
        });
      }
    }
    return out;
  }
  const { data, error } = await sb
    .from("businesses")
    .select("id, slug, name, page_active")
    .eq("owner_user_id", userId)
    .order("id", { ascending: true });
  if (error) throw new Error(error.message);
  return (
    (data ?? []) as {
      id: number;
      slug: string;
      name: string;
      page_active: boolean;
    }[]
  )
    .filter((row) => !isSharedDemoPageSlug(row.slug))
    .map((row) => ({
      businessId: row.id,
      slug: row.slug,
      name: row.name,
      pageActive: row.page_active,
    }));
}
