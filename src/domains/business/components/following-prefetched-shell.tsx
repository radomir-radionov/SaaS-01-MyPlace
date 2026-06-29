import { cookies } from "next/headers";
import { preload } from "react-dom";
import { HydrationBoundary } from "@tanstack/react-query";

import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { ConsumerFollowingPageClient } from "@/domains/business/components/consumer-following-page-client";
import {
  getFollowedBusinessLcpImageUrl,
  prefetchFollowedBusinesses,
} from "@/domains/business/server/following-prefetch";
import { listUserFollowedSlugs } from "@/domains/business/server/consumer-saved";
import { getCatalogBusinessCardImageProps } from "@/domains/business/lib/catalog-business-card-image";
import {
  FOLLOWED_BUSINESS_SLUGS_COOKIE,
  parseFollowedBusinessSlugsCookie,
} from "@/shared/lib/followed-business-slugs-cookie";

/** Streams followed-business TanStack state and LCP preload for /following. */
export async function FollowingPrefetchedShell() {
  const sessionUser = await getSessionUser();
  const initialFollowedSlugs = sessionUser
    ? await listUserFollowedSlugs(sessionUser.id)
    : parseFollowedBusinessSlugsCookie(
        (await cookies()).get(FOLLOWED_BUSINESS_SLUGS_COOKIE)?.value,
      );
  const [prefetch, lcpImageUrl] = await Promise.all([
    prefetchFollowedBusinesses(initialFollowedSlugs),
    getFollowedBusinessLcpImageUrl(initialFollowedSlugs),
  ]);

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
      <ConsumerFollowingPageClient
        initialFollowedSlugs={initialFollowedSlugs}
        initialBusinessesBySlug={prefetch.businessesBySlug}
      />
    </HydrationBoundary>
  );
}
