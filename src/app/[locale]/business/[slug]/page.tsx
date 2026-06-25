import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BusinessPublicPageContent } from "@/domains/business/components/business-public-page-content";
import { loadPublicBusinessPageData } from "@/domains/business/server/public-business-seo";
import { buildBusinessPageJsonLd } from "@/shared/lib/seo/business-json-ld";
import { JsonLd } from "@/shared/lib/seo/json-ld";
import { buildLocalizedMetadata } from "@/shared/lib/seo/metadata";
import { truncateMetaDescription } from "@/shared/lib/seo/truncate";
import { PUBLIC_CATALOG_REVALIDATE_SECONDS } from "@/shared/lib/revalidation/public-catalog";

export const revalidate = PUBLIC_CATALOG_REVALIDATE_SECONDS;

type PageProps = Readonly<{
  params: Promise<{ locale: string; slug: string }>;
}>;

async function loadPageData(slug: string) {
  const data = await loadPublicBusinessPageData(slug);
  if (!data) notFound();
  return data;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const data = await loadPublicBusinessPageData(slug);
  if (!data) {
    const t = await getTranslations({ locale, namespace: "business" });
    return { title: t("notFound") };
  }

  const t = await getTranslations({ locale, namespace: "business" });
  const { business } = data;
  const description =
    business.description.trim() ||
    t("seo.businessDescriptionFallback", {
      name: business.name,
      category: business.category,
      address: business.address,
    });
  const title = t("seo.businessTitle", {
    name: business.name,
    category: business.category,
  });

  return buildLocalizedMetadata({
    locale,
    href: `/business/${slug}`,
    title,
    description: truncateMetaDescription(description),
    ogImage: business.banner ?? business.logo,
    robots: data.indexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
  });
}

export default async function BusinessPublicPage({ params }: PageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const data = await loadPageData(slug);
  const t = await getTranslations({ locale, namespace: "business" });
  const jsonLd = buildBusinessPageJsonLd(
    data.business,
    data.reviewStats,
    data.services,
    data.products,
    locale,
  );

  return (
    <>
      <JsonLd data={jsonLd} />
      <header className="sr-only">
        <h1>{data.business.name}</h1>
        <p>{data.business.description}</p>
        <nav aria-label={t("catalogue.title")}>
          <a href="#catalogue">{t("catalogue.tabs.services")}</a>
          <a href="#catalogue">{t("catalogue.tabs.products")}</a>
        </nav>
      </header>
      <BusinessPublicPageContent
        slug={slug}
        initialBusiness={data.business}
        initialServices={data.services}
        initialProducts={data.products}
      />
    </>
  );
}
