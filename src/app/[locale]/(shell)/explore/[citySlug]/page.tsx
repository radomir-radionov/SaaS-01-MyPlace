import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ExploreLocationPageContent } from "@/domains/marketing/components/explore-location-page-content";
import { loadExploreLocationPageData } from "@/domains/marketing/server/explore-pages";
import { buildExplorePageJsonLd } from "@/shared/lib/seo/explore-json-ld";
import { JsonLd } from "@/shared/lib/seo/json-ld";
import { buildLocalizedMetadata } from "@/shared/lib/seo/metadata";
import { truncateMetaDescription } from "@/shared/lib/seo/truncate";
import { PUBLIC_EXPLORE_REVALIDATE_SECONDS } from "@/shared/lib/revalidation/public-catalog";

export const revalidate = PUBLIC_EXPLORE_REVALIDATE_SECONDS;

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
    robots: data.indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
  });
}

export default async function ExploreCityPage({ params }: PageProps) {
  const { locale, citySlug } = await params;
  setRequestLocale(locale);
  const data = await loadExploreLocationPageData(citySlug);
  if (!data) notFound();

  const jsonLd = data.indexable
    ? buildExplorePageJsonLd(
        locale,
        data.locationLabel,
        null,
        data.businesses,
        data.citySlug,
        null,
      )
    : [];

  return (
    <>
      {jsonLd.map((entry) => (
        <JsonLd key={entry["@type"] as string} data={entry} />
      ))}
      <ExploreLocationPageContent
        locationLabel={data.locationLabel}
        categoryLabel={null}
        businesses={data.businesses}
        popularCategories={data.popularCategories}
      />
    </>
  );
}
