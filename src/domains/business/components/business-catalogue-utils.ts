import type {
  CatalogCategories,
  Product,
  Service,
} from "@/domains/business/schemas";

export const UNCATEGORIZED = "__uncategorized__";

export type CatalogueTab = "services" | "shop";

export type CatalogueItem =
  | { kind: "service"; item: Service }
  | { kind: "product"; item: Product };

export function getCatalogueItemCategory(entry: CatalogueItem): string {
  return entry.item.category?.trim() || UNCATEGORIZED;
}

export function listCatalogueCategories(
  items: CatalogueItem[],
  extraCategories: string[] = [],
): string[] {
  const merged = new Set<string>();
  for (const name of extraCategories) {
    const trimmed = name.trim();
    if (trimmed) merged.add(trimmed);
  }
  for (const { category } of groupCatalogueByCategory(items)) {
    merged.add(category);
  }
  return [...merged].sort((a, b) =>
    a === UNCATEGORIZED ? 1 : b === UNCATEGORIZED ? -1 : a.localeCompare(b),
  );
}

export function catalogCategoriesForTab(
  catalogCategories: CatalogCategories | null | undefined,
  tab: CatalogueTab,
): string[] {
  if (!catalogCategories) return [];
  return tab === "services" ? catalogCategories.services : catalogCategories.products;
}


export function filterCatalogueByCategory(
  items: CatalogueItem[],
  category: string,
): CatalogueItem[] {
  return items.filter((entry) => getCatalogueItemCategory(entry) === category);
}

export function groupCatalogueByCategory(
  items: CatalogueItem[],
): { category: string; items: CatalogueItem[] }[] {
  const map = new Map<string, CatalogueItem[]>();
  for (const entry of items) {
    const cat = getCatalogueItemCategory(entry);
    if (!map.has(cat)) map.set(cat, []);
    map.get(cat)!.push(entry);
  }
  const entries = [...map.entries()].sort(([a], [b]) =>
    a === UNCATEGORIZED ? 1 : b === UNCATEGORIZED ? -1 : a.localeCompare(b),
  );
  return entries.map(([category, grouped]) => ({ category, items: grouped }));
}

export function buildCatalogueItems(
  services: Service[],
  products: Product[],
): CatalogueItem[] {
  return [
    ...services.map((item) => ({ kind: "service" as const, item })),
    ...products.map((item) => ({ kind: "product" as const, item })),
  ];
}

export function filterCatalogueByTab(
  items: CatalogueItem[],
  tab: CatalogueTab,
): CatalogueItem[] {
  if (tab === "services") {
    return items.filter((entry) => entry.kind === "service");
  }
  return items.filter((entry) => entry.kind === "product");
}

export function sortCatalogueItems(items: CatalogueItem[]): CatalogueItem[] {
  return [...items].sort((a, b) => {
    if (a.item.sortOrder !== b.item.sortOrder) {
      return a.item.sortOrder - b.item.sortOrder;
    }
    return a.item.id - b.item.id;
  });
}

/** Maps UI category key to API/DB category (null when uncategorized). */
export function catalogueCategoryToApi(category: string): string | null {
  if (category === UNCATEGORIZED) return null;
  const trimmed = category.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function catalogCategoryDbKey(category: string | null | undefined): string {
  return category?.trim() || "";
}

export function catalogCategoryMatches(
  itemCategory: string | null,
  apiCategory: string | null,
): boolean {
  return catalogCategoryDbKey(itemCategory) === catalogCategoryDbKey(apiCategory);
}

type CatalogSortableRow = {
  id: number;
  category: string | null;
  sortOrder: number;
};

/** Updates TanStack Query cache shape after a reorder (before the API responds). */
export function applyOptimisticCatalogReorder<T extends CatalogSortableRow>(
  items: T[],
  orderedIds: number[],
  category: string | null,
): T[] {
  const idToOrder = new Map(orderedIds.map((id, index) => [id, index]));
  const updated = items.map((item) => {
    if (!catalogCategoryMatches(item.category, category)) return item;
    const nextOrder = idToOrder.get(item.id);
    if (nextOrder === undefined) return item;
    return { ...item, sortOrder: nextOrder };
  });
  return [...updated].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.id - b.id,
  );
}

/** Display price for catalogue cards and detail views. */
export function formatCataloguePrice(price: string): string | null {
  const trimmed = price.trim();
  if (!trimmed) return null;

  const numeric = Number(trimmed.replace(/[^0-9.-]/g, ""));
  if (Number.isFinite(numeric)) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(numeric);
  }

  return trimmed.startsWith("$") ? trimmed : `$${trimmed}`;
}

export const CATALOGUE_PAGE_SIZE = 50;
export const CATALOG_RESULT_PAGE_SIZE = 50;

export type PaginatedItems<T> = {
  pageItems: T[];
  totalPages: number;
  totalCount: number;
  page: number;
};

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize = CATALOG_RESULT_PAGE_SIZE,
): PaginatedItems<T> {
  const totalCount = items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const clampedPage = Math.min(Math.max(1, page), totalPages);
  const start = (clampedPage - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);

  return { pageItems, totalPages, totalCount, page: clampedPage };
}

export function paginateCatalogueItems(
  items: CatalogueItem[],
  page: number,
  pageSize = CATALOGUE_PAGE_SIZE,
): PaginatedItems<CatalogueItem> {
  return paginateItems(items, page, pageSize);
}
