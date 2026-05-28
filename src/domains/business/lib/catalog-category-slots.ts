import type { CatalogCategories } from "@/domains/business/schemas";

/** Counts non-empty category slots stored on a business (services + products tabs). */
export function countDefinedCatalogCategorySlots(
  catalogCategories: CatalogCategories | null | undefined,
): number {
  if (!catalogCategories) return 0;
  const nonEmpty = (names: string[]) =>
    names.map((name) => name.trim()).filter((name) => name.length > 0).length;
  return (
    nonEmpty(catalogCategories.services) + nonEmpty(catalogCategories.products)
  );
}
