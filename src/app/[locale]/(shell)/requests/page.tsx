import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ConsumerRequestsPageClient } from "@/domains/business/components/consumer-requests-page-client";
import { getPathname } from "@/shared/i18n/navigation";
import { routing } from "@/shared/i18n/routing";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const path = await getPathname({ locale, href: "/requests" });

  return {
    title: t("consumer.requests.metaTitle"),
    description: t("consumer.requests.metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({ locale: "en", href: "/requests" }),
        ru: await getPathname({ locale: "ru", href: "/requests" }),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/requests",
        }),
      },
    },
  };
}

export default async function RequestsPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ConsumerRequestsPageClient />;
}
