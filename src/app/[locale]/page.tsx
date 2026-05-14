import type {Metadata} from "next";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {getPathname} from "@/shared/i18n/navigation";
import {routing} from "@/shared/i18n/routing";
import HomePageClient from "./home-page-client";

export const dynamic = "force-static";

type Props = Readonly<{
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "home"});
  const path = await getPathname({locale, href: "/"});

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({locale: "en", href: "/"}),
        ru: await getPathname({locale: "ru", href: "/"}),
        "x-default": await getPathname({locale: routing.defaultLocale, href: "/"}),
      },
    },
  };
}

export default async function HomePage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  return <HomePageClient />;
}
