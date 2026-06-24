import type {
  BusinessPublic,
  Product,
  Service,
} from "@/domains/business/schemas";
import { isBusinessPubliclyIndexable } from "@/domains/business/lib/business-seo-indexable";
import {
  getProductByBusinessSlug,
  getReviewStats,
  getServiceByBusinessSlug,
} from "@/domains/business/server";
import { toBusinessPublic } from "@/domains/business/schemas";

export type PublicCatalogItemPageData = Readonly<{
  business: BusinessPublic;
  item: Service | Product;
  kind: "service" | "product";
  reviewStats: { averageRating: number | null; totalCount: number };
  indexable: boolean;
}>;

export async function loadPublicServicePageData(
  businessSlug: string,
  itemSlug: string,
): Promise<PublicCatalogItemPageData | null> {
  const result = await getServiceByBusinessSlug(businessSlug, itemSlug);
  if (!result) return null;
  const reviewStats = await getReviewStats(result.business.id, {
    itemKind: "service",
    itemId: result.service.id,
  });
  return {
    business: toBusinessPublic(result.business),
    item: result.service,
    kind: "service",
    reviewStats,
    indexable: isBusinessPubliclyIndexable({
      slug: result.business.slug,
      address: result.business.address,
      pageActive: true,
    }),
  };
}

export async function loadPublicProductPageData(
  businessSlug: string,
  itemSlug: string,
): Promise<PublicCatalogItemPageData | null> {
  const result = await getProductByBusinessSlug(businessSlug, itemSlug);
  if (!result) return null;
  const reviewStats = await getReviewStats(result.business.id, {
    itemKind: "product",
    itemId: result.product.id,
  });
  return {
    business: toBusinessPublic(result.business),
    item: result.product,
    kind: "product",
    reviewStats,
    indexable: isBusinessPubliclyIndexable({
      slug: result.business.slug,
      address: result.business.address,
      pageActive: true,
    }),
  };
}
