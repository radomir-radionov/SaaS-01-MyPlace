import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DashboardOverviewPageClient } from "@/domains/business/components/dashboard-overview-page-client";
import { getPathname } from "@/shared/i18n/navigation";
import { routing } from "@/shared/i18n/routing";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const path = await getPathname({ locale, href: "/overview" });

  return {
    title: t("overviewPage.metaTitle"),
    description: t("overviewPage.metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({ locale: "en", href: "/overview" }),
        ru: await getPathname({ locale: "ru", href: "/overview" }),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/overview",
        }),
      },
    },
  };
}

export default async function OverviewPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <DashboardOverviewPageClient />;
}
