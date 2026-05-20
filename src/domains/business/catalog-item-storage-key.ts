import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";

export type CatalogItemStorageRef = Readonly<{
  kind: "service" | "product";
  businessId: number;
  itemId: number;
}>;

const KEY_PATTERN = /^(service|product):(\d+):(\d+)$/;

export function catalogItemStorageKey(entry: CatalogueItem): string {
  return `${entry.kind}:${entry.item.businessId}:${entry.item.id}`;
}

export function parseCatalogItemStorageKey(
  key: string,
): CatalogItemStorageRef | null {
  const match = KEY_PATTERN.exec(key);
  if (!match) return null;
  const businessId = Number(match[2]);
  const itemId = Number(match[3]);
  if (!Number.isFinite(businessId) || !Number.isFinite(itemId)) return null;
  return {
    kind: match[1] as "service" | "product",
    businessId,
    itemId,
  };
}
