import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { TermsPageContent } from "@/domains/marketing/components/terms-page-content";
import { buildLocalizedMetadata } from "@/shared/lib/seo/metadata";

export const revalidate = 86_400;

type Props = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "terms" });

  return buildLocalizedMetadata({
    locale,
    href: "/terms",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function TermsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <TermsPageContent locale={locale} />;
}
