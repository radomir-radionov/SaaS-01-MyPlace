import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { MonetizationPageContent } from "@/domains/marketing/components/monetization-page-content";
import { buildLocalizedMetadata } from "@/shared/lib/seo/metadata";

export const dynamic = "force-static";

type Props = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "monetization" });

  return buildLocalizedMetadata({
    locale,
    href: "/monetization",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function MonetizationPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <MonetizationPageContent locale={locale} />;
}
