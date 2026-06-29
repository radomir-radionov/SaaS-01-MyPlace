import { QueryClient, dehydrate, type DehydratedState } from "@tanstack/react-query";

import { parseCatalogItemStorageKey } from "@/domains/business/catalog-item-storage-key";
import {
  resolvedCatalogItemsQueryKey,
  type ResolvedCatalogBusinessPayload,
} from "@/domains/business/queries/resolved-catalog-item-query";
import {
  toBusinessPublic,
  type BusinessPublic,
} from "@/domains/business/schemas";
import {
  getBusinessById,
  getProductsByBusinessId,
  getServicesByBusinessId,
} from "@/domains/business/server";

const MAX_BUSINESSES = 20;

function groupBusinessIds(keys: readonly string[]): number[] {
  const ids = new Set<number>();
  for (const key of keys) {
    const ref = parseCatalogItemStorageKey(key);
    if (ref) ids.add(ref.businessId);
  }
  return [...ids].sort((a, b) => a - b).slice(0, MAX_BUSINESSES);
}

async function fetchBusinessCatalog(
  businessId: number,
): Promise<ResolvedCatalogBusinessPayload | null> {
  const business = await getBusinessById(businessId);
  if (!business) return null;

  const [services, products] = await Promise.all([
    getServicesByBusinessId(businessId),
    getProductsByBusinessId(businessId),
  ]);

  return {
    business: toBusinessPublic(business),
    services,
    products,
  };
}

export type FavoritesPrefetchResult = Readonly<{
  dehydratedState: DehydratedState;
  payloadsByBusinessId: Record<number, ResolvedCatalogBusinessPayload>;
}>;

/** Seeds TanStack Query for favorited catalog items (SSR on /favorites). */
export async function prefetchFavoriteCatalogItems(
  keys: readonly string[],
): Promise<FavoritesPrefetchResult> {
  const businessIds = groupBusinessIds(keys);
  const queryClient = new QueryClient();
  const payloadsByBusinessId: Record<number, ResolvedCatalogBusinessPayload> =
    {};

  await Promise.allSettled(
    businessIds.map(async (businessId) => {
      try {
        const payload = await fetchBusinessCatalog(businessId);
        if (!payload) return;
        payloadsByBusinessId[businessId] = payload;
        queryClient.setQueryData(
          resolvedCatalogItemsQueryKey(businessId),
          payload,
        );
      } catch {
        // Client resolves missing listings after hydration.
      }
    }),
  );

  return {
    dehydratedState: dehydrate(queryClient),
    payloadsByBusinessId,
  };
}

export function getFavoriteItemLcpImageUrl(
  keys: readonly string[],
  payloadsByBusinessId: Readonly<
    Record<number, ResolvedCatalogBusinessPayload>
  >,
): string | null {
  for (const key of keys) {
    const ref = parseCatalogItemStorageKey(key);
    if (!ref) continue;

    const payload = payloadsByBusinessId[ref.businessId];
    if (!payload) continue;

    const item =
      ref.kind === "service"
        ? payload.services.find((service) => service.id === ref.itemId)
        : payload.products.find((product) => product.id === ref.itemId);

    if (item?.image) return item.image;
  }

  return null;
}

export type { BusinessPublic };
