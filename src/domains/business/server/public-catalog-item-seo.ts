import type {
  BusinessPublic,
  Product,
  Service,
} from "@/domains/business/schemas";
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
  };
}
