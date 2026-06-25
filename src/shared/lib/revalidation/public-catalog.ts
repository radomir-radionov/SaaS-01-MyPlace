import { revalidatePath } from "next/cache";

import { getBusinessById } from "@/domains/business/server";
import { withLocalePrefix } from "@/shared/i18n/auth-paths";
import { routing } from "@/shared/i18n/routing";

/** Public business profile + catalog item pages. */
export const PUBLIC_CATALOG_REVALIDATE_SECONDS = 600;

/** Business reviews page — fresher than the main profile cache. */
export const PUBLIC_REVIEWS_REVALIDATE_SECONDS = 120;

/** Explore location / category landing pages. */
export const PUBLIC_EXPLORE_REVALIDATE_SECONDS = 600;

/** Home shell when no catalog filters are present. */
export const PUBLIC_HOME_REVALIDATE_SECONDS = 300;

export type RevalidateBusinessPublicPagesOptions = Readonly<{
  /** Bust home catalog ISR — use when listings enter/leave the public index. */
  includeHome?: boolean;
}>;

function revalidatePathForAllLocales(pathWithoutLocale: string) {
  for (const locale of routing.locales) {
    revalidatePath(withLocalePrefix(locale, pathWithoutLocale));
  }
}

export function revalidateHomePages() {
  revalidatePathForAllLocales("/");
}

export function revalidateBusinessPublicPages(
  slug: string,
  options: RevalidateBusinessPublicPagesOptions = {},
) {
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
