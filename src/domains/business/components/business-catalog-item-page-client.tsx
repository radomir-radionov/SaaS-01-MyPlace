"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { useConsumerAccess } from "@/domains/auth/hooks/use-consumer-access";
import { useClientFavorites } from "@/domains/business/hooks/use-client-favorites";
import { useClientRequests } from "@/domains/business/hooks/use-client-requests";
import {
  formatCataloguePriceDisplay,
  getCatalogueItemCategory,
  UNCATEGORIZED,
  type CatalogueItem,
} from "@/domains/business/components/business-catalogue-utils";
import { CatalogueItemRating } from "@/domains/business/components/catalogue-item-rating";
import { BusinessCatalogueReviewsPanel } from "@/domains/business/components/business-catalogue-reviews-panel";
import { CatalogItemCardFavoriteAction } from "@/domains/business/components/catalog-item-card-favorite-action";
import { BusinessPublicChrome } from "@/domains/business/components/business-public-chrome";
import { BusinessPublicHeaderAccount } from "@/domains/business/components/business-public-header-account";
import { BusinessProfileBanner } from "@/domains/business/components/business-profile-hero";
import { pageMainClassName } from "@/domains/business/components/business-public-page-layout";
import { CatalogMediaPlaceholder } from "@/domains/business/components/catalog-media-placeholder";
import { Button } from "@/shared/components/ui/button";
import type { BusinessPublic, Product, Service } from "@/domains/business/schemas";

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
  const access = useConsumerAccess();
  const clientFavorites = useClientFavorites();
  const clientRequests = useClientRequests();
  const [failedImages, setFailedImages] = useState<string[]>([]);

  const entry: CatalogueItem =
    kind === "service"
      ? { kind: "service", item: item as Service }
      : { kind: "product", item: item as Product };

  const category = getCatalogueItemCategory(entry);
  const categoryLabel =
    category === UNCATEGORIZED ? t("otherCategory") : category;
  const images = (item.images.length > 0 ? item.images : item.image ? [item.image] : [])
    .filter((value) => value.trim() && !failedImages.includes(value));
  const primaryImage = images[0] ?? null;
  const formattedPrice = formatCataloguePriceDisplay(
    item.price,
    t("catalogue.priceOnRequest"),
    undefined,
    item.currency,
  );
  const businessHref = `/business/${business.slug}`;
  const isFavorite = clientFavorites.isFavorite(entry);
  const isInRequest = clientRequests.isInRequest(entry);

  return (
    <div className="flex min-h-screen flex-col bg-brand-bg pb-20 font-sans">
      <BusinessPublicChrome
        showBack
        backFallbackHref={businessHref}
        backLabel={t("back")}
        account={<BusinessPublicHeaderAccount />}
      />
      <div className="pt-16">
        <BusinessProfileBanner banner={business.banner} />
        <main className={pageMainClassName(false)}>
          <article className="business-card p-6 sm:p-10">
            <p className="text-sm text-brand-muted">
              <Link href={businessHref} className="hover:text-brand-text">
                {business.name}
              </Link>
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-brand-text">
              {item.name}
            </h1>
            <p className="mt-2 text-xs font-mono uppercase tracking-widest text-brand-muted">
              {categoryLabel}
            </p>
            <p className={cnPrice()}>{formattedPrice}</p>
            <div className="mt-4">
              <CatalogueItemRating
                averageRating={item.averageRating}
                reviewCount={item.reviewCount}
              />
            </div>
            <div className="mt-6 overflow-hidden rounded-xl border border-brand-border bg-muted">
              {primaryImage ? (
                <Image
                  src={primaryImage}
                  alt={item.name}
                  width={1200}
                  height={800}
                  className="h-auto w-full object-cover"
                  onError={() =>
                    setFailedImages((current) =>
                      current.includes(primaryImage)
                        ? current
                        : [...current, primaryImage],
                    )
                  }
                />
              ) : (
                <CatalogMediaPlaceholder
                  variant={kind === "service" ? "service" : "product"}
                  className="min-h-[14rem]"
                />
              )}
            </div>
            {item.description.trim() ? (
              <p className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-brand-text">
                {item.description}
              </p>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-2">
              {access.canAddToRequest ? (
                <Button
                  type="button"
                  className="catalog-card-cta !rounded-full"
                  onClick={() => clientRequests.toggleInRequest(entry)}
                >
                  {isInRequest
                    ? t("catalogue.inRequest")
                    : t("catalogue.addToRequest")}
                </Button>
              ) : null}
              {access.canAddToFavorites ? (
                <CatalogItemCardFavoriteAction
                  isFavorite={isFavorite}
                  onToggle={() => clientFavorites.toggleFavorite(entry)}
                  placement="inline"
                />
              ) : null}
              <Button asChild variant="outline" className="!rounded-full">
                <Link href={businessHref}>{t("catalogue.viewBusinessPage")}</Link>
              </Button>
            </div>
          </article>
          <section className="mt-8">
            <BusinessCatalogueReviewsPanel
              businessId={business.id}
              slug={business.slug}
              itemKind={kind}
              itemId={item.id}
            />
          </section>
        </main>
      </div>
    </div>
  );
}

function cnPrice() {
  return "mt-4 text-2xl font-bold text-brand-text";
}
