import type {
  BusinessPublic,
  Product,
  Service,
} from "@/domains/business/schemas";
import { isBusinessPubliclyIndexable } from "@/domains/business/lib/business-seo-indexable";
import {
  getProductByBusinessSlug,
  getServiceByBusinessSlug,
} from "@/domains/business/server";
import { toBusinessPublic } from "@/domains/business/schemas";

export type PublicCatalogItemPageData = Readonly<{
  business: BusinessPublic;
  item: Service | Product;
  kind: "service" | "product";
  indexable: boolean;
}>;

export async function loadPublicServicePageData(
  businessSlug: string,
  itemSlug: string,
): Promise<PublicCatalogItemPageData | null> {
  const result = await getServiceByBusinessSlug(businessSlug, itemSlug);
  if (!result) return null;
  return {
    business: toBusinessPublic(result.business),
    item: result.service,
    kind: "service",
    indexable: isBusinessPubliclyIndexable({
      slug: result.business.slug,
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
  return {
    business: toBusinessPublic(result.business),
    item: result.product,
    kind: "product",
    indexable: isBusinessPubliclyIndexable({
      slug: result.business.slug,
      pageActive: true,
    }),
  };
}
