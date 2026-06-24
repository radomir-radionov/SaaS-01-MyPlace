import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DashboardYourPageContent } from "@/domains/business/components/dashboard-your-page-content";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });

  return buildPrivateShellMetadata({
    locale,
    href: "/your-page",
    title: t("layout.pages"),
    description: t("metaDescription"),
  });
}

export default async function YourPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <DashboardYourPageContent />;
}
