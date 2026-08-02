import { getSessionUser } from "@/domains/auth/server/get-session-user";
import { isBusinessPubliclyIndexable } from "@/domains/business/lib/business-seo-indexable";
import {
  getBusinessBySlug,
  getProductsByBusinessId,
  getServicesByBusinessId,
} from "@/domains/business/server";
import { isBusinessOwnedByUser } from "@/domains/business/server/ownership";
import { isBusinessPageActive } from "@/domains/business/server/page-active";
import { toBusinessPublic } from "@/domains/business/schemas";
import type {
  BusinessPublic,
  Product,
  Service,
} from "@/domains/business/schemas";

export type PublicBusinessPageData = Readonly<{
  business: BusinessPublic;
  services: Service[];
  products: Product[];
  indexable: boolean;
}>;

export async function loadPublicBusinessPageData(
  slug: string,
): Promise<PublicBusinessPageData | null> {
  const business = await getBusinessBySlug(slug);
  if (!business) return null;

  const pageActive = await isBusinessPageActive(business.id);
  let indexable = isBusinessPubliclyIndexable({
    slug: business.slug,
    pageActive,
  });

  if (!pageActive) {
    const sessionUser = await getSessionUser();
    const canPreview =
      sessionUser != null &&
      (await isBusinessOwnedByUser(business.id, sessionUser.id));
    if (!canPreview) return null;
    indexable = false;
  }

  const [services, products] = await Promise.all([
    getServicesByBusinessId(business.id, { limit: 40 }),
    getProductsByBusinessId(business.id, { limit: 40 }),
  ]);

  return {
    business: toBusinessPublic(business),
    services,
    products,
    indexable,
  };
}
