"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { CatalogSearchBusinessCard } from "@/domains/business/components/catalog-search-business-card";
import { useBusinessCategoryLabelResolver } from "@/domains/business/hooks/use-business-category-label";
import { CATALOG_LCP_PRIORITY_CARD_COUNT } from "@/domains/business/components/business-catalogue-grid";
import { buildExploreLocationHref } from "@/domains/business/lib/explore-slug";
import type { CatalogSearchBusinessHit } from "@/domains/business/schemas";

type ExploreLocationPageContentProps = Readonly<{
  locationLabel: string;
  categoryLabel: string | null;
  businesses: readonly CatalogSearchBusinessHit[];
  popularCategories: readonly string[];
}>;

const breadcrumbLinkClass =
  "text-muted-foreground transition-colors hover:text-foreground";
const breadcrumbSeparatorClass = "mx-1.5 text-muted-foreground/50";
const breadcrumbActiveClass =
  "inline-flex items-center rounded-md bg-muted px-2 py-0.5 font-medium text-foreground";

export function ExploreLocationPageContent({
  locationLabel,
  categoryLabel,
  businesses,
  popularCategories,
}: ExploreLocationPageContentProps) {
  const t = useTranslations("home.explore");
  const resolveCategoryLabel = useBusinessCategoryLabelResolver();
  const displayCategoryLabel = categoryLabel
    ? resolveCategoryLabel(categoryLabel)
    : null;

  return (
    <div className="w-full space-y-6">
      <nav aria-label={t("breadcrumbLabel")} className="text-sm">
        <ol className="flex flex-wrap items-center gap-y-1">
          <li className="inline-flex items-center">
            <Link href="/" className={breadcrumbLinkClass}>
              {t("breadcrumbHome")}
            </Link>
          </li>
          <li className="inline-flex items-center" aria-hidden>
            <span className={breadcrumbSeparatorClass}>/</span>
          </li>
          {displayCategoryLabel ? (
            <>
              <li className="inline-flex items-center">
                <Link
                  href={buildExploreLocationHref(locationLabel)}
                  className={breadcrumbLinkClass}
                >
                  {locationLabel}
                </Link>
              </li>
              <li className="inline-flex items-center" aria-hidden>
                <span className={breadcrumbSeparatorClass}>/</span>
              </li>
              <li className="inline-flex items-center">
                <span className={breadcrumbActiveClass} aria-current="page">
                  {displayCategoryLabel}
                </span>
              </li>
            </>
          ) : (
            <li className="inline-flex items-center">
              <span className={breadcrumbActiveClass} aria-current="page">
                {locationLabel}
              </span>
            </li>
          )}
        </ol>
      </nav>

      <header className="max-w-3xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-brand-text md:text-4xl">
          {displayCategoryLabel
            ? t("titleWithCategory", {
                location: locationLabel,
                category: displayCategoryLabel,
              })
            : t("title", { location: locationLabel })}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-brand-muted">
          {displayCategoryLabel
            ? t("subtitleWithCategory", {
                location: locationLabel,
                category: displayCategoryLabel,
              })
            : t("subtitle", { location: locationLabel })}
        </p>
      </header>

      {!displayCategoryLabel && popularCategories.length > 0 ? (
        <section aria-label={t("categoriesLabel")}>
          <ul className="flex flex-wrap gap-2">
            {popularCategories.map((category) => (
              <li key={category}>
                <Link
                  href={buildExploreLocationHref(locationLabel, category)}
                  className="inline-flex rounded-full border border-brand-border bg-card px-3 py-1.5 text-sm text-brand-text transition-colors hover:border-brand-text"
                >
                  {resolveCategoryLabel(category)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label={t("resultsLabel")}>
        {businesses.length === 0 ? (
          <p className="text-brand-muted">{t("empty")}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((business, index) => (
              <li key={business.id}>
                <CatalogSearchBusinessCard
                  business={business}
                  priority={index < CATALOG_LCP_PRIORITY_CARD_COUNT}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
