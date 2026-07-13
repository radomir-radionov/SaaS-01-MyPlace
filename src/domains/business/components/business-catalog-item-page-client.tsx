"use client";

import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useClientFavorites } from "@/domains/business/hooks/use-client-favorites";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import { useOwnedBusinesses } from "@/domains/business/hooks/use-owned-businesses";
import {
  isOwnBusinessId,
} from "@/domains/business/lib/consumer-ownership";
import {
  buildCatalogueItems,
  UNCATEGORIZED,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import {
  BusinessCatalogueItemDetailView,
} from "@/domains/business/components/business-catalogue-item-detail-view";
import { BusinessCatalogueItemCard } from "@/domains/business/components/business-catalogue-item-card";
import {
  BUSINESS_CATALOGUE_GRID_CLASS,
  BUSINESS_CATALOGUE_PAGE_DETAIL_CENTER_CLASS,
  BUSINESS_CATALOGUE_PAGE_DETAIL_VIEWPORT_CLASS,
} from "@/domains/business/components/business-catalogue-grid";
import { BusinessPublicChrome } from "@/domains/business/components/business-public-chrome";
import { BusinessPublicHeaderAccount } from "@/domains/business/components/business-public-header-account";
import { catalogItemPageMainClassName } from "@/domains/business/components/business-public-page-layout";
import {
  buildCatalogItemDeepLinkHref,
  buildCatalogItemReviewsHref,
} from "@/domains/business/lib/catalog-item-deep-link";
import {
  useProductsByBusinessId,
  useServicesByBusinessId,
} from "@/domains/business/queries";
import type { BusinessPublic, Product, Service } from "@/domains/business/schemas";
import { cn } from "@/shared/lib/utils";

const RELATED_ITEMS_LIMIT = 8;

type BusinessCatalogItemPageClientProps = Readonly<{
  business: BusinessPublic;
  item: Service | Product;
  kind: "service" | "product";
  reviewStats?: { averageRating: number | null; totalCount: number };
}>;

export function BusinessCatalogItemPageClient({
  business,
  item,
  kind,
  reviewStats,
}: BusinessCatalogItemPageClientProps) {
  const t = useTranslations("business");
  const router = useRouter();
  const access = useConsumerAccess();
  const { businessIds: ownedBusinessIds } = useOwnedBusinesses();
  const clientFavorites = useClientFavorites();
  const clientRequests = useClientRequests();
  const isOwnListing = isOwnBusinessId(ownedBusinessIds, business.id);
  const canRequestFromThisBusiness = access.canAddToRequest && !isOwnListing;
  const canFavoriteFromThisBusiness = access.canAddToFavorites && !isOwnListing;

  const entry: CatalogueItem =
    kind === "service"
      ? { kind: "service", item: item as Service }
      : { kind: "product", item: item as Product };

  const businessHref = `/business/${business.slug}`;
  const reviewsPageHref = buildCatalogItemReviewsHref(business.slug, entry);
  const isFavorite = clientFavorites.isFavorite(entry);
  const isInRequest = clientRequests.isInRequest(entry);

  const formatCategory = useCallback(
    (category: string) =>
      category === UNCATEGORIZED ? t("otherCategory") : category,
    [t],
  );

  const servicesQuery = useServicesByBusinessId(business.id);
  const productsQuery = useProductsByBusinessId(business.id);

  const relatedItems = useMemo(() => {
    const services = servicesQuery.data ?? [];
    const products = productsQuery.data ?? [];
    return buildCatalogueItems(services, products)
      .filter(
        (candidate) =>
          !(
            candidate.kind === entry.kind &&
            candidate.item.id === entry.item.id
          ),
      )
      .slice(0, RELATED_ITEMS_LIMIT);
  }, [entry.item.id, entry.kind, productsQuery.data, servicesQuery.data]);

  const handleRelatedSelect = useCallback(
    (relatedEntry: CatalogueItem) => {
      router.push(buildCatalogItemDeepLinkHref(business.slug, relatedEntry));
    },
    [business.slug, router],
  );

  const onAddToRequest = canRequestFromThisBusiness
    ? (catalogueEntry: CatalogueItem) =>
        clientRequests.toggleInRequest(catalogueEntry)
    : undefined;
  const onAddToFavorites = canFavoriteFromThisBusiness
    ? (catalogueEntry: CatalogueItem) =>
        clientFavorites.toggleFavorite(catalogueEntry)
    : undefined;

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
          <div
            className={cn(
              BUSINESS_CATALOGUE_PAGE_DETAIL_CENTER_CLASS,
              BUSINESS_CATALOGUE_PAGE_DETAIL_VIEWPORT_CLASS,
            )}
          >
            <BusinessCatalogueItemDetailView
              entry={entry}
              slug={business.slug}
              businessName={business.name}
              formatCategory={formatCategory}
              layout="page"
              onAddToFavorites={onAddToFavorites}
              onAddToRequest={onAddToRequest}
              isFavorite={isFavorite}
              isInRequest={isInRequest}
              reviewStats={reviewStats}
              reviewsPageHref={reviewsPageHref}
              showInlineCtas
            />
          </div>

          {hasRelatedItems ? (
            <section
              className="min-w-0 overflow-x-clip"
              aria-labelledby="catalog-item-related-heading"
            >
              <h2
                id="catalog-item-related-heading"
                className="mb-4 text-lg font-bold tracking-tight text-brand-text sm:mb-5 sm:text-xl"
              >
                {t("catalogue.detail.moreFromSeller", { name: business.name })}
              </h2>
              <ul className={BUSINESS_CATALOGUE_GRID_CLASS}>
                {relatedItems.map((relatedEntry) => (
                  <li key={`${relatedEntry.kind}-${relatedEntry.item.id}`}>
                    <BusinessCatalogueItemCard
                      entry={relatedEntry}
                      onSelect={handleRelatedSelect}
                      requestAction={
                        canRequestFromThisBusiness
                          ? {
                              isInRequest: clientRequests.isInRequest(
                                relatedEntry,
                              ),
                              onToggle: () =>
                                clientRequests.toggleInRequest(relatedEntry),
                            }
                          : undefined
                      }
                      favoriteAction={
                        canFavoriteFromThisBusiness
                          ? {
                              isFavorite:
                                clientFavorites.isFavorite(relatedEntry),
                              onToggle: () =>
                                clientFavorites.toggleFavorite(relatedEntry),
                            }
                          : undefined
                      }
                    />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </main>
      </div>
    </div>
  );
}
