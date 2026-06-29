import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { FavoritesPrefetchedShell } from "@/domains/business/components/favorites-prefetched-shell";
import { CatalogResultGridSkeleton } from "@/domains/business/components/catalog-search-card-skeleton";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });

  return buildPrivateShellMetadata({
    locale,
    href: "/favorites",
    title: t("consumer.favorites.metaTitle"),
    description: t("consumer.favorites.metaDescription"),
  });
}

export default async function FavoritesPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense
      fallback={
        <div className="w-full">
          <CatalogResultGridSkeleton kind="services" count={8} />
        </div>
      }
    >
      <FavoritesPrefetchedShell />
    </Suspense>
  );
}
