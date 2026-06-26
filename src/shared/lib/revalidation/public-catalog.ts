import { revalidatePath, revalidateTag } from "next/cache";

import { getBusinessById } from "@/domains/business/server";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";
import { routing } from "@/shared/i18n/routing";
import {
  CATALOG_FACETS_CACHE_TAG,
  CATALOG_PAGES_CACHE_TAG,
} from "@/shared/lib/revalidation/public-catalog.constants";

export {
  CATALOG_FACETS_CACHE_TAG,
  CATALOG_PAGES_CACHE_TAG,
  PUBLIC_CATALOG_REVALIDATE_SECONDS,
  PUBLIC_EXPLORE_REVALIDATE_SECONDS,
  PUBLIC_HOME_REVALIDATE_SECONDS,
  PUBLIC_REVIEWS_REVALIDATE_SECONDS,
} from "@/shared/lib/revalidation/public-catalog.constants";

export type RevalidateBusinessPublicPagesOptions = Readonly<{
  /** Bust home catalog ISR — use when listings enter/leave the public index. */
  includeHome?: boolean;
}>;

function revalidatePathForAllLocales(pathWithoutLocale: string) {
  for (const locale of routing.locales) {
    revalidatePath(withLocalePrefix(locale, pathWithoutLocale));
  }
}

function revalidateCatalogDataCache() {
  revalidateTag(CATALOG_FACETS_CACHE_TAG, "max");
  revalidateTag(CATALOG_PAGES_CACHE_TAG, "max");
}

export function revalidateHomePages() {
  revalidateCatalogDataCache();
  revalidatePathForAllLocales("/");
}

export function revalidateBusinessPublicPages(
  slug: string,
  options: RevalidateBusinessPublicPagesOptions = {},
) {
  revalidateCatalogDataCache();
  revalidatePathForAllLocales(`/business/${slug}`);
  revalidatePathForAllLocales(`/business/${slug}/reviews`);

  if (options.includeHome) {
    revalidateHomePages();
  }
}

export function revalidateBusinessCatalogItemPage(
  businessSlug: string,
  itemSlug: string,
  kind: "product" | "service",
) {
  const segment = kind === "product" ? "products" : "services";
  revalidatePathForAllLocales(
    `/business/${businessSlug}/${segment}/${itemSlug}`,
  );
  revalidateBusinessPublicPages(businessSlug);
}

export async function revalidateBusinessPublicPagesById(
  businessId: number,
  options: RevalidateBusinessPublicPagesOptions = {},
): Promise<void> {
  const business = await getBusinessById(businessId);
  if (!business) return;
  revalidateBusinessPublicPages(business.slug, options);
}
