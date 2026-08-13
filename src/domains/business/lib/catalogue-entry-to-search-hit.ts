import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import type {
  BusinessPublic,
  CatalogSearchProductHit,
  CatalogSearchServiceHit,
} from "@/domains/business/schemas";

/** Maps storefront catalogue rows to home catalog search card hits. */
export function catalogueEntryToSearchHit(
  business: BusinessPublic,
  entry: CatalogueItem,
): CatalogSearchServiceHit | CatalogSearchProductHit {
  const businessHit = {
    id: business.id,
    slug: business.slug,
    name: business.name,
    logo: business.logo ?? null,
  };
  const catalogRow = {
    id: entry.item.id,
    slug: entry.item.slug,
    name: entry.item.name,
    description: entry.item.description,
    price: entry.item.price,
    compareAtPrice: entry.item.compareAtPrice ?? null,
    currency: entry.item.currency,
    category: entry.item.category,
    image: entry.item.image,
    images: entry.item.images,
  };
  if (entry.kind === "service") {
    return { service: catalogRow, business: businessHit };
  }
  return { product: catalogRow, business: businessHit };
}
