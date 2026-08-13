import type {
  CatalogCategories,
  Product,
  Service,
} from "@/domains/business/schemas";
import {
  DEFAULT_CATALOG_CURRENCY,
  normalizeCatalogCurrency,
  type CatalogCurrencyCode,
} from "@/domains/business/lib/catalog-currencies";

export const UNCATEGORIZED = "__uncategorized__";

/** Seller-defined fallback category when clearing a catalog tab category. */
export const CATALOG_CATEGORY_OTHER = "Other";

/** System category for items left after a seller removes their category. */
export const CATALOG_CATEGORY_ARCHIVED = "Archived";

export function isCatalogOtherCategory(category: string): boolean {
  return category.trim().toLowerCase() === CATALOG_CATEGORY_OTHER.toLowerCase();
}

export function isCatalogArchivedCategory(category: string): boolean {
  return category.trim().toLowerCase() === CATALOG_CATEGORY_ARCHIVED.toLowerCase();
}

/** Reserved catalogue category names — not editable or removable in the seller UI. */
export function isCatalogReservedCategory(category: string): boolean {
  return isCatalogOtherCategory(category) || isCatalogArchivedCategory(category);
}

/** Catalogue price on grid/search item cards — logo gradient, slightly below detail size. */
export const catalogPriceClassName =
  "catalog-price w-fit shrink-0 text-2xl font-bold tracking-tight tabular-nums";

export const catalogPriceDetailClassName =
  "catalog-price shrink-0 text-2xl font-bold tabular-nums";

export const catalogPriceCompactClassName =
  "catalog-price text-sm font-semibold tabular-nums";

export type CatalogueTab = "services" | "shop";

export type CatalogueItem =
  | { kind: "service"; item: Service }
  | { kind: "product"; item: Product };

export function getCatalogueItemCategory(entry: CatalogueItem): string {
  return entry.item.category?.trim() || UNCATEGORIZED;
}

/** Extra photos shown on marketplace catalogue cards (hover/swipe). */
export const CATALOGUE_CARD_GALLERY_MAX_IMAGES = 3;

/** Primary image first, then additional gallery URLs (deduped). */
export function getCatalogueItemGalleryImages(item: {
  image: string | null;
  images: string[];
}): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  const append = (value: string | null | undefined) => {
    const trimmed = value?.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    ordered.push(trimmed);
  };
  append(item.image);
  if (Array.isArray(item.images)) {
    for (const value of item.images) append(value);
  }
  return ordered;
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

/** Seller-defined category names for a tab (sorted, no empty strings). */
export function listDefinedCatalogCategories(
  catalogCategories: CatalogCategories | null | undefined,
  tab: CatalogueTab,
): string[] {
  return catalogCategoriesForTab(catalogCategories, tab)
    .map((name) => name.trim())
    .filter((name) => name.length > 0)
    .sort((a, b) => a.localeCompare(b));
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

export const CATALOGUE_CURRENCY = DEFAULT_CATALOG_CURRENCY;

/**
 * Official Belarusian ruble graphic (NBRB, Jan 2026) is not widely font-supported yet
 * (Unicode U+20C5 pending). UI uses the SVG glyph; strings fall back to Cyrillic «Б».
 */
export const BYN_CURRENCY_SYMBOL_FALLBACK = "Б";

export type CataloguePriceParts = {
  amount: string;
  symbol: string;
  currency: CatalogCurrencyCode;
};

/** Currency symbol for catalogue prices (matches `formatCataloguePrice`). */
export function getCatalogueCurrencySymbol(
  locale = "en-US",
  currency: CatalogCurrencyCode = DEFAULT_CATALOG_CURRENCY,
): string {
  if (currency === "BYN") return BYN_CURRENCY_SYMBOL_FALLBACK;

  const part = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  })
    .formatToParts(1)
    .find((p) => p.type === "currency");
  return part?.value.trim() ?? "$";
}

/** Numeric string for price inputs (strips symbols and grouping). */
export function stripPriceFormatting(price: string): string {
  return price.trim().replace(/[^0-9.,-]/g, "").replace(",", ".");
}

/** Amount + currency for catalogue cards (number first, then symbol). */
export function formatCataloguePriceParts(
  price: string,
  locale = "en-US",
  currency: CatalogCurrencyCode = DEFAULT_CATALOG_CURRENCY,
): CataloguePriceParts | null {
  const trimmed = price.trim();
  if (!trimmed) return null;

  const resolvedCurrency = normalizeCatalogCurrency(currency);
  const symbol = getCatalogueCurrencySymbol(locale, resolvedCurrency);
  const numeric = Number(stripPriceFormatting(trimmed));

  if (Number.isFinite(numeric)) {
    const amount = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(numeric);
    return { amount, symbol, currency: resolvedCurrency };
  }

  const amount = trimmed.endsWith(symbol)
    ? trimmed.slice(0, -symbol.length).trim()
    : trimmed.startsWith(symbol)
      ? trimmed.slice(symbol.length).trim()
      : trimmed;
  return { amount, symbol, currency: resolvedCurrency };
}

/** Display price for catalogue cards and detail views (`150 Б`, not `BYN 150`). */
export function formatCataloguePrice(
  price: string,
  locale = "en-US",
  currency: CatalogCurrencyCode = DEFAULT_CATALOG_CURRENCY,
): string | null {
  const parts = formatCataloguePriceParts(price, locale, currency);
  if (!parts) return null;
  return `${parts.amount}\u00A0${parts.symbol}`;
}

/** Display price or a caller-provided label when price is empty/unparseable. */
export function formatCataloguePriceDisplay(
  price: string,
  emptyLabel: string,
  locale = "en-US",
  currency: CatalogCurrencyCode = DEFAULT_CATALOG_CURRENCY,
): string {
  return formatCataloguePrice(price, locale, currency) ?? emptyLabel;
}

export const CATALOGUE_PAGE_SIZE = 40;
export const CATALOG_RESULT_PAGE_SIZE = 40;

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
