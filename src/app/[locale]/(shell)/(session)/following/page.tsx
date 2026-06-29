import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { FollowingPrefetchedShell } from "@/domains/business/components/following-prefetched-shell";
import { CatalogResultGridSkeleton } from "@/domains/business/components/catalog-search-card-skeleton";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });

  return buildPrivateShellMetadata({
    locale,
    href: "/following",
    title: t("consumer.following.metaTitle"),
    description: t("consumer.following.metaDescription"),
  });
}

export default async function FollowingPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense
      fallback={
        <div className="w-full">
          <CatalogResultGridSkeleton kind="businesses" count={6} />
        </div>
      }
    >
      <FollowingPrefetchedShell />
    </Suspense>
  );
}
