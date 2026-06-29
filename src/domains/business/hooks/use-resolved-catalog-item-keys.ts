"use client";

import { useCallback, useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import {
  parseCatalogItemStorageKey,
  type CatalogItemStorageRef,
} from "@/domains/business/catalog-item-storage-key";
import type { BusinessPublic, Product, Service } from "@/domains/business/schemas";
import { fetchAPI } from "@/domains/business/queries/api-client";
import {
  resolvedCatalogItemsQueryKey,
  type ResolvedCatalogBusinessPayload,
} from "@/domains/business/queries/resolved-catalog-item-query";

const MAX_BUSINESSES = 20;

function groupRefsByBusiness(
  keys: readonly string[],
): Map<number, CatalogItemStorageRef[]> {
  const byBusiness = new Map<number, CatalogItemStorageRef[]>();
  for (const key of keys) {
    const ref = parseCatalogItemStorageKey(key);
    if (!ref) continue;
    const list = byBusiness.get(ref.businessId) ?? [];
    list.push(ref);
    byBusiness.set(ref.businessId, list);
  }
  return byBusiness;
}

function findCatalogueItem(
  payload: ResolvedCatalogBusinessPayload,
  ref: CatalogItemStorageRef,
): CatalogueItem | null {
  if (ref.kind === "service") {
    const item = payload.services.find((s) => s.id === ref.itemId);
    return item ? { kind: "service", item } : null;
  }
  const item = payload.products.find((p) => p.id === ref.itemId);
  return item ? { kind: "product", item } : null;
}

export function useResolvedCatalogItemKeys(
  keys: readonly string[],
  initialPayloadsByBusinessId?: Readonly<
    Record<number, ResolvedCatalogBusinessPayload>
  >,
) {
  const parsedCount = useMemo(
    () => keys.filter((k) => parseCatalogItemStorageKey(k) != null).length,
    [keys],
  );

  const businessIds = useMemo(() => {
    const ids = [...groupRefsByBusiness(keys).keys()].sort((a, b) => a - b);
    return ids.slice(0, MAX_BUSINESSES);
  }, [keys]);

  const queries = useQueries({
    queries: businessIds.map((businessId) => ({
      queryKey: resolvedCatalogItemsQueryKey(businessId),
      queryFn: async (): Promise<ResolvedCatalogBusinessPayload> => {
        const [business, services, products] = await Promise.all([
          fetchAPI<BusinessPublic>(`/businesses/${businessId}`),
          fetchAPI<Service[]>(`/services?businessId=${businessId}`),
          fetchAPI<Product[]>(`/products?businessId=${businessId}`),
        ]);
        return { business, services, products };
      },
      initialData: initialPayloadsByBusinessId?.[businessId],
      enabled: businessIds.length > 0,
      staleTime: 60_000,
    })),
  });

  const isLoading = queries.some((q) => q.isPending);
  const isError = queries.some((q) => q.isError);

  const refetch = useCallback(() => {
    void Promise.all(queries.map((query) => query.refetch()));
  }, [queries]);

  const { entries, missingCount } = useMemo(() => {
    const payloadById = new Map<number, ResolvedCatalogBusinessPayload>();
    for (let i = 0; i < businessIds.length; i++) {
      const data = queries[i]?.data;
      if (data) payloadById.set(businessIds[i]!, data);
    }

    const resolved: CatalogueItem[] = [];
    let missing = 0;
    const refsByBusiness = groupRefsByBusiness(keys);

    for (const [businessId, refs] of refsByBusiness) {
      const payload = payloadById.get(businessId);
      if (!payload) {
        missing += refs.length;
        continue;
      }
      for (const ref of refs) {
        const entry = findCatalogueItem(payload, ref);
        if (entry) resolved.push(entry);
        else missing += 1;
      }
    }

    const invalidKeys = keys.length - parsedCount;
    missing += invalidKeys;

    return { entries: resolved, missingCount: missing };
  }, [keys, businessIds, queries, parsedCount]);

  const businessesById = useMemo(() => {
    const map = new Map<number, BusinessPublic>();
    for (let i = 0; i < businessIds.length; i++) {
      const data = queries[i]?.data;
      if (data) map.set(businessIds[i]!, data.business);
    }
    return map;
  }, [businessIds, queries]);

  return { entries, missingCount, isLoading, isError, refetch, businessesById };
}
