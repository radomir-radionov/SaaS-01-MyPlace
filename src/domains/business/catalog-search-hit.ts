import type { CatalogueItem } from "@/domains/business/components/business-catalogue-utils";
import { normalizeCatalogCurrency } from "@/domains/business/lib/catalog-currencies";
import type {
  CatalogSearchProductHit,
  CatalogSearchServiceHit,
} from "@/domains/business/schemas";
import type { Product, Service } from "@/domains/business/schemas";

type CatalogSearchItemHit = CatalogSearchServiceHit | CatalogSearchProductHit;

function catalogSearchItemBase(
  hit: CatalogSearchItemHit,
): Omit<Service, "id"> & { id: number } {
  const isService = "service" in hit;
  const raw = isService ? hit.service : hit.product;
  return {
    id: raw.id,
    businessId: hit.business.id,
    slug: raw.slug,
    name: raw.name,
    description: raw.description,
    price: raw.price,
    currency: normalizeCatalogCurrency(raw.currency),
    category: raw.category,
    image: raw.image,
    images: raw.images.length ? raw.images : raw.image ? [raw.image] : [],
    status: "active",
    sortOrder: 0,
    averageRating: null,
    reviewCount: 0,
  };
}

/** Build a catalogue entry from a catalog search/browse hit for client favorites storage. */
export function catalogSearchHitToCatalogueItem(
  hit: CatalogSearchItemHit,
): CatalogueItem {
  const base = catalogSearchItemBase(hit);
  if ("service" in hit) {
    return { kind: "service", item: base as Service };
  }
  return { kind: "product", item: base as Product };
}
