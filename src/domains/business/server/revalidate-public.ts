import { getBusinessById } from "@/domains/business/server";
import {
  revalidateBusinessPublicPages,
  type RevalidateBusinessPublicPagesOptions,
} from "@/shared/lib/revalidation/public-catalog";

/**
 * Resolves business slug then busts public paths.
 * Lives in the business domain so shared revalidation stays free of domain imports.
 */
export async function revalidateBusinessPublicPagesById(
  businessId: number,
  options: RevalidateBusinessPublicPagesOptions = {},
): Promise<void> {
  const business = await getBusinessById(businessId);
  if (!business) return;
  revalidateBusinessPublicPages(business.slug, options);
}
