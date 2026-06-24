import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ConsumerFavoritesPageClient } from "@/domains/business/components/consumer-favorites-page-client";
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
  await params;
  return <ConsumerFavoritesPageClient />;
}
