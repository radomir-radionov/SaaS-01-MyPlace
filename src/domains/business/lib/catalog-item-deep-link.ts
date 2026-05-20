import { catalogSearchHitToCatalogueItem } from "@/domains/business/catalog-search-hit";
import {
  catalogItemStorageKey,
  parseCatalogItemStorageKey,
  type CatalogItemStorageRef,
} from "@/domains/business/catalog-item-storage-key";
import type { CatalogueItem, CatalogueTab } from "@/domains/business/components/business-catalogue-utils";
import {
  buildCatalogueItems,
  CATALOGUE_PAGE_SIZE,
  filterCatalogueByCategory,
  filterCatalogueByTab,
  getCatalogueItemCategory,
  sortCatalogueItems,
} from "@/domains/business/components/business-catalogue-utils";
import type {
  CatalogSearchProductHit,
  CatalogSearchServiceHit,
} from "@/domains/business/schemas";
import type { Product, Service } from "@/domains/business/schemas";

export const CATALOG_ITEM_QUERY_PARAM = "item";

export type CatalogueItemView = Readonly<{
  entry: CatalogueItem;
  tab: CatalogueTab;
  category: string;
  page: number;
}>;

export function buildCatalogItemDeepLinkHref(
  slug: string,
  entry: CatalogueItem,
): string {
  const item = catalogItemStorageKey(entry);
  return `/business/${slug}?${CATALOG_ITEM_QUERY_PARAM}=${encodeURIComponent(item)}`;
}

export function buildCatalogItemDeepLinkHrefFromHit(
  hit: CatalogSearchServiceHit | CatalogSearchProductHit,
): string {
  const entry = catalogSearchHitToCatalogueItem(hit);
  return buildCatalogItemDeepLinkHref(hit.business.slug, entry);
}

export function parseCatalogItemQueryParam(
  value: string | null,
): CatalogItemStorageRef | null {
  if (!value) return null;
  return parseCatalogItemStorageKey(value);
}

export function findCatalogueItemView(
  services: Service[],
  products: Product[],
  ref: CatalogItemStorageRef,
): CatalogueItemView | null {
  const allItems = buildCatalogueItems(services, products);
  const entry = allItems.find(
    (candidate) =>
      candidate.kind === ref.kind && candidate.item.id === ref.itemId,
  );
  if (!entry) return null;

  const tab: CatalogueTab = ref.kind === "service" ? "services" : "shop";
  const category = getCatalogueItemCategory(entry);
  const tabItems = sortCatalogueItems(filterCatalogueByTab(allItems, tab));
  const categoryItems = filterCatalogueByCategory(tabItems, category);
  const index = categoryItems.findIndex(
    (candidate) =>
      candidate.kind === entry.kind && candidate.item.id === entry.item.id,
  );
  if (index < 0) return null;

  const page = Math.floor(index / CATALOGUE_PAGE_SIZE) + 1;

  return {
    entry,
    tab,
    category,
    page,
  };
}
