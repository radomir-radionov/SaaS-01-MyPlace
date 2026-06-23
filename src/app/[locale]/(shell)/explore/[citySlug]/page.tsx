import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ExploreLocationPageContent } from "@/domains/marketing/components/explore-location-page-content";
import { loadExploreLocationPageData } from "@/domains/marketing/server/explore-pages";
import { listPublicCatalogCategories } from "@/domains/business/server";
import { buildLocalizedMetadata } from "@/shared/lib/seo/metadata";
import { truncateMetaDescription } from "@/shared/lib/seo/truncate";

type PageProps = Readonly<{
  params: Promise<{ locale: string; citySlug: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, citySlug } = await params;
  const data = await loadExploreLocationPageData(citySlug);
  if (!data) {
    const t = await getTranslations({ locale, namespace: "home.explore" });
    return { title: t("notFound") };
  }

  const t = await getTranslations({ locale, namespace: "home.explore" });
  const title = t("metaTitle", { location: data.locationLabel });
  const description = truncateMetaDescription(
    t("metaDescription", { location: data.locationLabel }),
  );

  return buildLocalizedMetadata({
    locale,
    href: `/explore/${data.citySlug}`,
    title,
    description,
    robots: { index: true, follow: true },
  });
}

export default async function ExploreCityPage({ params }: PageProps) {
  const { locale, citySlug } = await params;
  setRequestLocale(locale);
  const [data, facets] = await Promise.all([
    loadExploreLocationPageData(citySlug),
    listPublicCatalogCategories(),
  ]);
  if (!data) notFound();

  return (
    <ExploreLocationPageContent
      locationLabel={data.locationLabel}
      categoryLabel={null}
      businesses={data.businesses}
      popularCategories={facets.categories.slice(0, 8)}
    />
  );
}
