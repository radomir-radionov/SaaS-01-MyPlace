import { countDefinedCatalogCategorySlots } from "@/domains/business/lib/catalog-category-slots";
import type { CatalogCategories } from "@/domains/business/schemas";
import { countActivePagesOwnedByUser } from "@/domains/business/server/page-active";
import {
  getBusinessById,
  getProductsByBusinessId,
  getServicesByBusinessId,
} from "@/domains/business/server";
import type { OwnerUsage } from "@/domains/auth/owner-subscription-limits";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

function parseCatalogCategoriesRow(value: unknown): CatalogCategories | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { services?: unknown; products?: unknown };
  if (!Array.isArray(row.services) || !Array.isArray(row.products)) return null;
  return {
    services: row.services.filter((item): item is string => typeof item === "string"),
    products: row.products.filter((item): item is string => typeof item === "string"),
  };
}

export async function getOwnerCatalogUsage(userId: string): Promise<OwnerUsage> {
  const { listBusinessesOwnedByUser } = await import("./ownership");
  const owned = await listBusinessesOwnedByUser(userId);
  const businessIds = owned.map((row) => row.businessId);
  const activeBusinessCount = await countActivePagesOwnedByUser(userId);

  if (businessIds.length === 0) {
    return { businesses: 0, categories: 0, services: 0, products: 0 };
  }

  const sb = getSupabaseAdmin();
  if (!sb) {
    let categories = 0;
    let services = 0;
    let products = 0;
    for (const businessId of businessIds) {
      const [business, serviceList, productList] = await Promise.all([
        getBusinessById(businessId),
        getServicesByBusinessId(businessId),
        getProductsByBusinessId(businessId),
      ]);
      categories += countDefinedCatalogCategorySlots(business?.catalogCategories);
      services += serviceList.length;
      products += productList.length;
    }
    return {
      businesses: activeBusinessCount,
      categories,
      services,
      products,
    };
  }

  const [servicesResult, productsResult, businessesResult] = await Promise.all([
    sb
      .from("services")
      .select("*", { count: "exact", head: true })
      .in("business_id", businessIds),
    sb
      .from("products")
      .select("*", { count: "exact", head: true })
      .in("business_id", businessIds),
    sb
      .from("businesses")
      .select("catalog_categories")
      .in("id", businessIds),
  ]);

  if (servicesResult.error) throw new Error(servicesResult.error.message);
  if (productsResult.error) throw new Error(productsResult.error.message);
  if (businessesResult.error) throw new Error(businessesResult.error.message);

  const categories = (
    (businessesResult.data ?? []) as Array<{ catalog_categories: unknown }>
  ).reduce(
    (total, row) =>
      total + countDefinedCatalogCategorySlots(parseCatalogCategoriesRow(row.catalog_categories)),
    0,
  );

  return {
    businesses: activeBusinessCount,
    categories,
    services: servicesResult.count ?? 0,
    products: productsResult.count ?? 0,
  };
}
