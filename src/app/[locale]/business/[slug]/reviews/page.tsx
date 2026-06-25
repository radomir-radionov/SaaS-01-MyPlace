import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BusinessReviewsPageClient } from "@/domains/business/components/business-reviews-page-client";
import { getReviewsForBusiness } from "@/domains/business/server";
import { loadPublicBusinessPageData } from "@/domains/business/server/public-business-seo";
import { buildReviewsPageJsonLd } from "@/shared/lib/seo/business-json-ld";
import { JsonLd } from "@/shared/lib/seo/json-ld";
import { buildLocalizedMetadata } from "@/shared/lib/seo/metadata";
import { truncateMetaDescription } from "@/shared/lib/seo/truncate";
import {
  PUBLIC_REVIEWS_REVALIDATE_SECONDS,
} from "@/shared/lib/revalidation/public-catalog";

export const revalidate = PUBLIC_REVIEWS_REVALIDATE_SECONDS;

type PageProps = Readonly<{
  params: Promise<{ locale: string; slug: string }>;
}>;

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
  const title = t("seo.reviewsTitle", { name: data.business.name });
  const description = truncateMetaDescription(
    data.business.description.trim() ||
      t("seo.businessDescriptionFallback", {
        name: data.business.name,
        category: data.business.category,
        address: data.business.address,
      }),
  );

  return buildLocalizedMetadata({
    locale,
    href: `/business/${slug}/reviews`,
    title,
    description,
    ogImage: data.business.banner ?? data.business.logo,
    robots: data.indexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
  });
}

export default async function BusinessReviewsPage({ params }: PageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const data = await loadPublicBusinessPageData(slug);
  if (!data) notFound();

  const reviews = await getReviewsForBusiness(data.business.id, {
    sort: "newest",
    limit: 10,
    offset: 0,
  });

  const jsonLd = buildReviewsPageJsonLd(
    data.business,
    data.reviewStats,
    reviews,
    locale,
  );

  return (
    <>
      <JsonLd data={jsonLd} />
      <BusinessReviewsPageClient
        slug={slug}
        initialBusiness={data.business}
      />
    </>
  );
}
