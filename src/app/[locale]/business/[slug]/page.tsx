import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BusinessPublicPageContent } from "@/domains/business/components/business-public-page-content";
import { resolveBusinessDisplayName } from "@/domains/business/lib/resolve-business-display-name";
import { translateBusinessCategoryForLocale } from "@/domains/business/lib/translate-business-category";
import { loadPublicBusinessPageData } from "@/domains/business/server/public-business-seo";
import { buildBusinessPageJsonLd } from "@/shared/lib/seo/business-json-ld";
import { JsonLd } from "@/shared/lib/seo/json-ld";
import { buildLocalizedMetadata } from "@/shared/lib/seo/metadata";
import { truncateMetaDescription } from "@/shared/lib/seo/truncate";

/** Keep in sync with `PUBLIC_CATALOG_REVALIDATE_SECONDS` in public-catalog.ts */
export const revalidate = 600;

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
  const displayName = resolveBusinessDisplayName(business, locale);
  const displayCategory = translateBusinessCategoryForLocale(
    business.category,
    locale,
  );
  const description =
    business.description.trim() ||
    t("seo.businessDescriptionFallback", {
      name: displayName,
      category: displayCategory,
      address: business.address,
    });
  const title = t("seo.businessTitle", {
    name: displayName,
    category: displayCategory,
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
  const displayName = resolveBusinessDisplayName(data.business, locale);
  const jsonLd = buildBusinessPageJsonLd(
    { ...data.business, name: displayName },
    data.reviewStats,
    data.services,
    data.products,
    locale,
  );

  return (
    <>
      <JsonLd data={jsonLd} />
      <header className="sr-only">
        <h1>{displayName}</h1>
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
