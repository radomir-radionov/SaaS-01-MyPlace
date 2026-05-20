import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { HelpContactPageContent } from "@/domains/marketing/components/help-contact-page-content";
import { getPathname } from "@/shared/i18n/navigation";
import { routing } from "@/shared/i18n/routing";

export const dynamic = "force-dynamic";

type Props = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "help" });
  const path = await getPathname({ locale, href: "/help/contact" });

  return {
    title: t("contactMetaTitle"),
    description: t("contactMetaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({ locale: "en", href: "/help/contact" }),
        ru: await getPathname({ locale: "ru", href: "/help/contact" }),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/help/contact",
        }),
      },
    },
  };
}

export default async function HelpContactPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <HelpContactPageContent />;
}
