import { QueryClient, dehydrate, type DehydratedState } from "@tanstack/react-query";

import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { resolvedFollowQueryKey } from "@/domains/business/queries/resolved-follow-query";
import { getBusinessBySlug } from "@/domains/business/server";
import { isBusinessOwnedByUser } from "@/domains/business/server/ownership";
import { isBusinessPageActive } from "@/domains/business/server/page-active";
import { toBusinessPublic, type BusinessPublic } from "@/domains/business/schemas";

const MAX_FOLLOWS = 50;

async function fetchFollowedBusiness(slug: string): Promise<BusinessPublic> {
  const business = await getBusinessBySlug(slug);
  if (!business) {
    throw new Error("Business not found");
  }

  const pageActive = await isBusinessPageActive(business.id);
  if (!pageActive) {
    const sessionUser = await getSessionUser();
    const canPreview =
      sessionUser != null &&
      (await isBusinessOwnedByUser(business.id, sessionUser.id));
    if (!canPreview) {
      throw new Error("Business not found");
    }
  }

  return toBusinessPublic(business);
}

export type FollowingPrefetchResult = Readonly<{
  dehydratedState: DehydratedState;
  businessesBySlug: Record<string, BusinessPublic>;
}>;

/** Seeds TanStack Query for followed businesses (SSR on /following). */
export async function prefetchFollowedBusinesses(
  slugs: readonly string[],
): Promise<FollowingPrefetchResult> {
  const limited = slugs.slice(0, MAX_FOLLOWS);
  const queryClient = new QueryClient();
  const businessesBySlug: Record<string, BusinessPublic> = {};

  await Promise.allSettled(
    limited.map(async (slug) => {
      try {
        const business = await fetchFollowedBusiness(slug);
        businessesBySlug[slug] = business;
        queryClient.setQueryData(resolvedFollowQueryKey(slug), business);
      } catch {
        // Client resolves missing / inactive listings after hydration.
      }
    }),
  );

  return {
    dehydratedState: dehydrate(queryClient),
    businessesBySlug,
  };
}

export async function getFollowedBusinessLcpImageUrl(
  slugs: readonly string[],
): Promise<string | null> {
  const slug = slugs[0];
  if (!slug) return null;

  try {
    const business = await fetchFollowedBusiness(slug);
    return business.banner ?? business.logo ?? null;
  } catch {
    return null;
  }
}
