import type {Metadata} from "next";
import {PricingPageContent} from "@/domains/marketing/components/pricing-page-content";
import {getPathname} from "@/shared/i18n/navigation";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {routing} from "@/shared/i18n/routing";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "pricing"});
  const path = await getPathname({locale, href: "/pricing"});

  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({locale: "en", href: "/pricing"}),
        ru: await getPathname({locale: "ru", href: "/pricing"}),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/pricing",
        }),
      },
    },
  };
}

export default async function PricingPage({params}: PageProps) {
  const {locale} = await params;
  setRequestLocale(locale);

  return <PricingPageContent locale={locale} />;
}
