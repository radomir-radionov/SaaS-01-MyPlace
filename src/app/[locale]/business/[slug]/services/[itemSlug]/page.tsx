import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BusinessCatalogItemPageClient } from "@/domains/business/components/business-catalog-item-page-client";
import { loadPublicServicePageData } from "@/domains/business/server/public-catalog-item-seo";
import { buildServiceJsonLd } from "@/shared/lib/seo/business-json-ld";
import { JsonLd } from "@/shared/lib/seo/json-ld";
import { buildLocalizedMetadata } from "@/shared/lib/seo/metadata";
import { truncateMetaDescription } from "@/shared/lib/seo/truncate";
import { PUBLIC_CATALOG_REVALIDATE_SECONDS } from "@/shared/lib/revalidation/public-catalog";

export const revalidate = PUBLIC_CATALOG_REVALIDATE_SECONDS;

type PageProps = Readonly<{
  params: Promise<{ locale: string; slug: string; itemSlug: string }>;
}>;

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale, slug, itemSlug } = await params;
  const data = await loadPublicServicePageData(slug, itemSlug);
  if (!data) {
    const t = await getTranslations({ locale, namespace: "business" });
    return { title: t("notFound") };
  }

  const t = await getTranslations({ locale, namespace: "business" });
  const title = t("seo.serviceTitle", {
    name: data.item.name,
    businessName: data.business.name,
  });
  const description = truncateMetaDescription(
    data.item.description.trim() ||
      t("seo.businessDescriptionFallback", {
        name: data.business.name,
        category: data.business.category,
        address: data.business.address,
      }),
  );

  return buildLocalizedMetadata({
    locale,
    href: `/business/${slug}/services/${itemSlug}`,
    title,
    description,
    ogImage: data.item.image ?? data.business.banner ?? data.business.logo,
    robots: data.indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
  });
}

export default async function BusinessServicePage({ params }: PageProps) {
  const { locale, slug, itemSlug } = await params;
  setRequestLocale(locale);
  const data = await loadPublicServicePageData(slug, itemSlug);
  if (!data) notFound();

  const jsonLd = buildServiceJsonLd(
    data.business,
    data.item as import("@/domains/business/schemas").Service,
    locale,
  );

  return (
    <>
      <JsonLd data={jsonLd} />
      <BusinessCatalogItemPageClient
        business={data.business}
        item={data.item}
        kind="service"
      />
    </>
  );
}
