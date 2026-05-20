import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { HelpFaqPageContent } from "@/domains/marketing/components/help-faq-page-content";
import { getPathname } from "@/shared/i18n/navigation";
import { routing } from "@/shared/i18n/routing";

export const dynamic = "force-dynamic";

type Props = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "help" });
  const path = await getPathname({ locale, href: "/help/faq" });

  return {
    title: t("faqMetaTitle"),
    description: t("faqMetaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({ locale: "en", href: "/help/faq" }),
        ru: await getPathname({ locale: "ru", href: "/help/faq" }),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/help/faq",
        }),
      },
    },
  };
}

export default async function HelpFaqPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <HelpFaqPageContent />;
}
