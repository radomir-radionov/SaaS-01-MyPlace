"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { CatalogSearchBusinessCard } from "@/domains/business/components/catalog-search-business-card";
import { buildExploreLocationHref } from "@/domains/business/lib/explore-slug";
import type { CatalogSearchBusinessHit } from "@/domains/business/schemas";

type ExploreLocationPageContentProps = Readonly<{
  locationLabel: string;
  categoryLabel: string | null;
  businesses: readonly CatalogSearchBusinessHit[];
  popularCategories: readonly string[];
}>;

export function ExploreLocationPageContent({
  locationLabel,
  categoryLabel,
  businesses,
  popularCategories,
}: ExploreLocationPageContentProps) {
  const t = useTranslations("home.explore");

  return (
    <div className="mx-auto w-full max-w-app px-3 py-8 md:px-5">
      <nav className="text-sm text-brand-muted">
        <Link href="/" className="hover:text-brand-text">
          {t("breadcrumbHome")}
        </Link>
        <span aria-hidden className="mx-2">
          /
        </span>
        {categoryLabel ? (
          <>
            <Link
              href={buildExploreLocationHref(locationLabel)}
              className="hover:text-brand-text"
            >
              {locationLabel}
            </Link>
            <span aria-hidden className="mx-2">
              /
            </span>
            <span className="text-brand-text">{categoryLabel}</span>
          </>
        ) : (
          <span className="text-brand-text">{locationLabel}</span>
        )}
      </nav>

      <header className="mt-4 max-w-3xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-brand-text md:text-4xl">
          {categoryLabel
            ? t("titleWithCategory", {
                location: locationLabel,
                category: categoryLabel,
              })
            : t("title", { location: locationLabel })}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-brand-muted">
          {categoryLabel
            ? t("subtitleWithCategory", {
                location: locationLabel,
                category: categoryLabel,
              })
            : t("subtitle", { location: locationLabel })}
        </p>
      </header>

      {!categoryLabel && popularCategories.length > 0 ? (
        <section className="mt-6" aria-label={t("categoriesLabel")}>
          <ul className="flex flex-wrap gap-2">
            {popularCategories.map((category) => (
              <li key={category}>
                <Link
                  href={buildExploreLocationHref(locationLabel, category)}
                  className="inline-flex rounded-full border border-brand-border bg-card px-3 py-1.5 text-sm text-brand-text transition-colors hover:border-brand-text"
                >
                  {category}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-8" aria-label={t("resultsLabel")}>
        {businesses.length === 0 ? (
          <p className="text-brand-muted">{t("empty")}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((business) => (
              <li key={business.id}>
                <CatalogSearchBusinessCard business={business} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
