import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { HelpFaqPageContent } from "@/domains/marketing/components/help-faq-page-content";
import { buildLocalizedMetadata } from "@/shared/lib/seo/metadata";

export const dynamic = "force-static";

type Props = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "help" });

  return buildLocalizedMetadata({
    locale,
    href: "/help/faq",
    title: t("faqMetaTitle"),
    description: t("faqMetaDescription"),
  });
}

export default async function HelpFaqPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <HelpFaqPageContent locale={locale} />;
}
