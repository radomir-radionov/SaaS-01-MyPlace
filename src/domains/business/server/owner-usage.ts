import { countActivePagesOwnedByUser } from "@/domains/business/server/page-active";
import {
  getProductsByBusinessId,
  getServicesByBusinessId,
} from "@/domains/business/server";
import type { OwnerUsage } from "@/domains/auth/owner-subscription-limits";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";

export async function getOwnerCatalogUsage(userId: string): Promise<OwnerUsage> {
  const { listBusinessesOwnedByUser } = await import("./ownership");
  const owned = await listBusinessesOwnedByUser(userId);
  const businessIds = owned.map((row) => row.businessId);
  const activeBusinessCount = await countActivePagesOwnedByUser(userId);

  if (businessIds.length === 0) {
    return { businesses: 0, services: 0, products: 0 };
  }

  const sb = getSupabaseAdmin();
  if (!sb) {
    let services = 0;
    let products = 0;
    for (const businessId of businessIds) {
      const [serviceList, productList] = await Promise.all([
        getServicesByBusinessId(businessId),
        getProductsByBusinessId(businessId),
      ]);
      services += serviceList.length;
      products += productList.length;
    }
    return {
      businesses: activeBusinessCount,
      services,
      products,
    };
  }

  const [servicesResult, productsResult] = await Promise.all([
    sb
      .from("services")
      .select("*", { count: "exact", head: true })
      .in("business_id", businessIds),
    sb
      .from("products")
      .select("*", { count: "exact", head: true })
      .in("business_id", businessIds),
  ]);

  if (servicesResult.error) throw new Error(servicesResult.error.message);
  if (productsResult.error) throw new Error(productsResult.error.message);

  return {
    businesses: activeBusinessCount,
    services: servicesResult.count ?? 0,
    products: productsResult.count ?? 0,
  };
}
