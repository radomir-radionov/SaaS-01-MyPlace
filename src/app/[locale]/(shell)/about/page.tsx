import type {Metadata} from "next";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {getPathname} from "@/shared/i18n/navigation";
import {routing} from "@/shared/i18n/routing";
import {AboutPageContent} from "@/domains/marketing/components/about-page-content";

export const dynamic = "force-static";

type Props = Readonly<{
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "about"});
  const path = await getPathname({locale, href: "/about"});

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({locale: "en", href: "/about"}),
        ru: await getPathname({locale: "ru", href: "/about"}),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/about",
        }),
      },
    },
  };
}

export default async function AboutPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  return <AboutPageContent />;
}
