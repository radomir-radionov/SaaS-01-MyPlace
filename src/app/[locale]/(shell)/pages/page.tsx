import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DashboardPagesContent } from "@/domains/business/components/dashboard-pages-content";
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
    href: "/pages",
    title: t("pages.metaTitle"),
    description: t("pages.metaDescription"),
  });
}

export default async function PagesPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <DashboardPagesContent />;
}
