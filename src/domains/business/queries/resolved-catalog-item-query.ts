import type { BusinessPublic, Product, Service } from "@/domains/business/schemas";

export const resolvedCatalogItemsQueryKey = (businessId: number) =>
  ["resolved-catalog-items", businessId] as const;

export type ResolvedCatalogBusinessPayload = Readonly<{
  business: BusinessPublic;
  services: Service[];
  products: Product[];
}>;
