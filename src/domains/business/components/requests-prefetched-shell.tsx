import { cookies } from "next/headers";
import { preload } from "react-dom";
import { HydrationBoundary } from "@tanstack/react-query";

import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { ConsumerRequestsPageClient } from "@/domains/business/components/consumer-requests-page-client";
import { RequestsLcpDocumentImage } from "@/domains/business/components/requests-lcp-document-image";
import { getRequestRowThumbnailImageProps } from "@/domains/business/lib/request-row-thumbnail-image";
import { listUserRequestKeys } from "@/domains/business/server/consumer-saved";
import { prefetchRequestsPage } from "@/domains/business/server/requests-prefetch";
import {
  REQUEST_CATALOG_ITEM_KEYS_COOKIE,
  parseRequestCatalogItemKeysCookie,
} from "@/shared/lib/request-catalog-item-keys-cookie";

/** Streams requested catalog + conversation TanStack state and SSR LCP for /requests. */
export async function RequestsPrefetchedShell() {
  const sessionUser = await getSessionUser();
  const initialItemKeys = sessionUser
    ? await listUserRequestKeys(sessionUser.id)
    : parseRequestCatalogItemKeysCookie(
        (await cookies()).get(REQUEST_CATALOG_ITEM_KEYS_COOKIE)?.value,
      );
  const prefetch = await prefetchRequestsPage({ initialItemKeys });

  if (prefetch.lcpImageUrl) {
    const { props } = getRequestRowThumbnailImageProps({
      src: prefetch.lcpImageUrl,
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
      {prefetch.lcpImageUrl ? (
        <RequestsLcpDocumentImage src={prefetch.lcpImageUrl} />
      ) : null}
      <ConsumerRequestsPageClient
        initialItemKeys={initialItemKeys}
        initialPayloadsByBusinessId={prefetch.payloadsByBusinessId}
        initialConversations={prefetch.conversations}
      />
    </HydrationBoundary>
  );
}
