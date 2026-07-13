import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";

export type OwnedBusinessSets = Readonly<{
  businessIds: ReadonlySet<number>;
  slugs: ReadonlySet<string>;
}>;

export function isOwnCatalogItem(
  ownedBusinessIds: ReadonlySet<number>,
  entry: CatalogueItem,
): boolean {
  return ownedBusinessIds.has(entry.item.businessId);
}

export function isOwnBusinessId(
  ownedBusinessIds: ReadonlySet<number>,
  businessId: number,
): boolean {
  return ownedBusinessIds.has(businessId);
}

export function isOwnBusinessSlug(
  ownedSlugs: ReadonlySet<string>,
  slug: string,
): boolean {
  return ownedSlugs.has(slug);
}
