import { dedupeSlug, slugify } from "@/shared/lib/slugify";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

type CatalogKind = "service" | "product";

function tableForKind(kind: CatalogKind): "services" | "products" {
  return kind === "service" ? "services" : "products";
}

async function listExistingSlugs(
  businessId: number,
  kind: CatalogKind,
  excludeId?: number,
): Promise<Set<string>> {
  const sb = getSupabaseAdmin();
  if (!sb) return new Set();

  const { data, error } = await sb
    .from(tableForKind(kind))
    .select("id, slug")
    .eq("business_id", businessId);
  if (error) throw new Error(error.message);

  const slugs = new Set<string>();
  for (const row of (data ?? []) as { id: number; slug: string }[]) {
    if (excludeId != null && row.id === excludeId) continue;
    if (row.slug?.trim()) slugs.add(row.slug.trim());
  }
  return slugs;
}

export function slugifyCatalogItemName(name: string): string {
  return slugify(name);
}

export async function resolveUniqueCatalogItemSlug(
  businessId: number,
  name: string,
  kind: CatalogKind,
  options: { excludeId?: number; preferredSlug?: string | null } = {},
): Promise<string> {
  const base = slugify(options.preferredSlug?.trim() || name);
  const existing = await listExistingSlugs(
    businessId,
    kind,
    options.excludeId,
  );
  return dedupeSlug(base, existing);
}

export function resolveUniqueCatalogItemSlugDemo(
  name: string,
  existing: ReadonlySet<string>,
  preferredSlug?: string | null,
): string {
  const base = slugify(preferredSlug?.trim() || name);
  return dedupeSlug(base, existing);
}
