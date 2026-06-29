import { QueryClient, dehydrate, type DehydratedState } from "@tanstack/react-query";

import type { BusinessPublic, Product, Service } from "@/domains/business/schemas";
import { loadPublicBusinessPageData } from "@/domains/business/server/public-business-seo";

export type PageWorkspacePrefetchResult = Readonly<{
  dehydratedState: DehydratedState;
  business: BusinessPublic;
  services: Service[];
  products: Product[];
  lcpImageUrl: string | null;
}>;

/** Seeds TanStack Query for the page workspace editor (SSR on /pages/[slug]). */
export async function prefetchPageWorkspace(
  slug: string,
): Promise<PageWorkspacePrefetchResult | null> {
  const data = await loadPublicBusinessPageData(slug);
  if (!data) return null;

  const queryClient = new QueryClient();
  queryClient.setQueryData(["business", slug], data.business);
  queryClient.setQueryData(["services", data.business.id], data.services);
  queryClient.setQueryData(["products", data.business.id], data.products);

  return {
    dehydratedState: dehydrate(queryClient),
    business: data.business,
    services: data.services,
    products: data.products,
    lcpImageUrl: data.business.banner ?? data.business.logo ?? null,
  };
}
