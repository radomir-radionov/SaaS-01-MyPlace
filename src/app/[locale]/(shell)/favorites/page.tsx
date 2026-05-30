import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ConsumerFavoritesPageClient } from "@/domains/business/components/consumer-favorites-page-client";
import { getPathname } from "@/shared/i18n/navigation";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const path = await getPathname({ locale, href: "/favorites" });

  return {
    title: t("consumer.favorites.metaTitle"),
    description: t("consumer.favorites.metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({ locale: "en", href: "/favorites" }),
        ru: await getPathname({ locale: "ru", href: "/favorites" }),
      },
    },
    openGraph: {
      url: path,
    },
  };
}

export default async function FavoritesPage({ params }: PageProps) {
  await params;
  return <ConsumerFavoritesPageClient />;
}
