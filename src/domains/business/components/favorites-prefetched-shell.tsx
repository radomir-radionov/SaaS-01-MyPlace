import { cookies } from "next/headers";
import { preload } from "react-dom";
import { HydrationBoundary } from "@tanstack/react-query";

import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { ConsumerFavoritesPageClient } from "@/domains/business/components/consumer-favorites-page-client";
import { getCatalogBusinessCardImageProps } from "@/domains/business/lib/catalog-business-card-image";
import { listUserFavoriteKeys } from "@/domains/business/server/consumer-saved";
import {
  getFavoriteItemLcpImageUrl,
  prefetchFavoriteCatalogItems,
} from "@/domains/business/server/favorites-prefetch";
import {
  FAVORITE_CATALOG_ITEM_KEYS_COOKIE,
  parseFavoriteCatalogItemKeysCookie,
} from "@/shared/lib/favorite-catalog-item-keys-cookie";

/** Streams favorited catalog TanStack state and LCP preload for /favorites. */
export async function FavoritesPrefetchedShell() {
  const sessionUser = await getSessionUser();
  const initialItemKeys = sessionUser
    ? await listUserFavoriteKeys(sessionUser.id)
    : parseFavoriteCatalogItemKeysCookie(
        (await cookies()).get(FAVORITE_CATALOG_ITEM_KEYS_COOKIE)?.value,
      );
  const prefetch = await prefetchFavoriteCatalogItems(initialItemKeys);
  const lcpImageUrl = getFavoriteItemLcpImageUrl(
    initialItemKeys,
    prefetch.payloadsByBusinessId,
  );

  if (lcpImageUrl) {
    const { props } = getCatalogBusinessCardImageProps({
      src: lcpImageUrl,
      priority: true,
    });
    preload(props.src, {
      as: "image",
      fetchPriority: "high",
      imageSrcSet: props.srcSet,
      imageSizes: props.sizes,
    });
  }

  return (
    <HydrationBoundary state={prefetch.dehydratedState}>
      <ConsumerFavoritesPageClient
        initialItemKeys={initialItemKeys}
        initialPayloadsByBusinessId={prefetch.payloadsByBusinessId}
      />
    </HydrationBoundary>
  );
}
