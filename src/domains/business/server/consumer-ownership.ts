import { parseCatalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import { listBusinessesOwnedByUser } from "@/domains/business/server/ownership";

export async function getOwnedBusinessIdsForUser(
  userId: string,
): Promise<Set<number>> {
  const rows = await listBusinessesOwnedByUser(userId);
  return new Set(rows.map((row) => row.businessId));
}

export async function getOwnedBusinessSlugsForUser(
  userId: string,
): Promise<Set<string>> {
  const rows = await listBusinessesOwnedByUser(userId);
  return new Set(rows.map((row) => row.slug));
}

export function filterCatalogItemKeysForOwner(
  keys: readonly string[],
  ownedBusinessIds: ReadonlySet<number>,
): string[] {
  return keys.filter((key) => {
    const parsed = parseCatalogItemStorageKey(key);
    if (!parsed) return true;
    return !ownedBusinessIds.has(parsed.businessId);
  });
}

export function filterFollowedSlugsForOwner(
  slugs: readonly string[],
  ownedSlugs: ReadonlySet<string>,
): string[] {
  return slugs.filter((slug) => !ownedSlugs.has(slug));
}
