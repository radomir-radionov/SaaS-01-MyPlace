import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { HelpContactPageContent } from "@/domains/marketing/components/help-contact-page-content";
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
    href: "/help/contact",
    title: t("contactMetaTitle"),
    description: t("contactMetaDescription"),
  });
}

export default async function HelpContactPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <HelpContactPageContent locale={locale} />;
}
