"use client";

import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/shared/i18n/navigation";
import {
  buildCatalogueItems,
  UNCATEGORIZED,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { BusinessCatalogItemPageDetail } from "@/domains/business/components/business-catalog-item-page-detail";
import { BusinessCatalogueItemCard } from "@/domains/business/components/business-catalogue-item-card";
import { BUSINESS_CATALOGUE_GRID_CLASS } from "@/domains/business/components/business-catalogue-grid";
import { BusinessPublicChrome } from "@/domains/business/components/business-public-chrome";
import { BusinessPublicHeaderAccount } from "@/domains/business/components/business-public-header-account";
import { catalogItemPageMainClassName } from "@/domains/business/components/business-public-page-layout";
import {
  buildCatalogItemDeepLinkHref,
} from "@/domains/business/lib/catalog-item-deep-link";
import {
  useProductsByBusinessId,
  useServicesByBusinessId,
} from "@/domains/business/queries";
import type { BusinessPublic, Product, Service } from "@/domains/business/schemas";

const RELATED_ITEMS_LIMIT = 8;

type BusinessCatalogItemPageClientProps = Readonly<{
  business: BusinessPublic;
  item: Service | Product;
  kind: "service" | "product";
}>;

export function BusinessCatalogItemPageClient({
  business,
  item,
  kind,
}: BusinessCatalogItemPageClientProps) {
  const t = useTranslations("business");
  const router = useRouter();

  const entry: CatalogueItem =
    kind === "service"
      ? { kind: "service", item: item as Service }
      : { kind: "product", item: item as Product };

  const businessHref = `/business/${business.slug}`;

  const formatCategory = useCallback(
    (category: string) =>
      category === UNCATEGORIZED ? t("otherCategory") : category,
    [t],
  );

  const servicesQuery = useServicesByBusinessId(business.id);
  const productsQuery = useProductsByBusinessId(business.id);

  const catalogueReady =
    !servicesQuery.isLoading && !productsQuery.isLoading;
  const relatedItems = useMemo(() => {
    if (!catalogueReady) return [];
    const services = servicesQuery.data ?? [];
    const products = productsQuery.data ?? [];
    return buildCatalogueItems(services, products)
      .filter((candidate) => candidate.kind === entry.kind)
      .filter(
        (candidate) =>
          !(
            candidate.kind === entry.kind &&
            candidate.item.id === entry.item.id
          ),
      )
      .slice(0, RELATED_ITEMS_LIMIT);
  }, [
    catalogueReady,
    entry.item.id,
    entry.kind,
    productsQuery.data,
    servicesQuery.data,
  ]);

  const handleRelatedSelect = useCallback(
    (relatedEntry: CatalogueItem) => {
      router.push(buildCatalogItemDeepLinkHref(business.slug, relatedEntry));
    },
    [business.slug, router],
  );

  const hasRelatedItems = relatedItems.length > 0;

  return (
    <div className="flex min-h-screen min-w-0 flex-col overflow-x-clip bg-brand-bg font-sans">
      <BusinessPublicChrome
        showBack
        backFallbackHref={businessHref}
        backLabel={t("back")}
        account={<BusinessPublicHeaderAccount />}
      />
      <div className="min-w-0 overflow-x-clip pt-16">
        <main className={catalogItemPageMainClassName(hasRelatedItems)}>
          <BusinessCatalogItemPageDetail
            entry={entry}
            slug={business.slug}
            business={business}
            businessName={business.name}
            formatCategory={formatCategory}
          />

          {hasRelatedItems ? (
            <section
              className="mt-10 min-w-0 space-y-4 overflow-x-clip sm:mt-12 sm:space-y-5"
              aria-labelledby="catalog-item-related-heading"
            >
              <h2
                id="catalog-item-related-heading"
                className="text-lg font-semibold tracking-tight text-foreground"
              >
                {t("catalogue.detail.moreFromSeller", { name: business.name })}
              </h2>
              <div className={BUSINESS_CATALOGUE_GRID_CLASS}>
                {relatedItems.map((relatedEntry) => (
                  <BusinessCatalogueItemCard
                    key={`${relatedEntry.kind}-${relatedEntry.item.id}`}
                    entry={relatedEntry}
                    onSelect={handleRelatedSelect}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </main>
      </div>
    </div>
  );
}
