import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DashboardYourPageContent } from "@/domains/business/components/dashboard-your-page-content";
import { getPathname } from "@/shared/i18n/navigation";
import { routing } from "@/shared/i18n/routing";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const path = await getPathname({ locale, href: "/your-page" });

  return {
    title: t("layout.pages"),
    description: t("metaDescription"),
    robots: { index: false, follow: true },
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({ locale: "en", href: "/your-page" }),
        ru: await getPathname({ locale: "ru", href: "/your-page" }),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/your-page",
        }),
      },
    },
  };
}

export default async function YourPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <DashboardYourPageContent />;
}
