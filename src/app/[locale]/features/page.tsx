import type {Metadata} from "next";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {getPathname} from "@/shared/i18n/navigation";
import {routing} from "@/shared/i18n/routing";
import FeaturesPageClient from "./features-page-client";

export const dynamic = "force-static";

type Props = Readonly<{
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "features"});
  const path = await getPathname({locale, href: "/features"});

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({locale: "en", href: "/features"}),
        ru: await getPathname({locale: "ru", href: "/features"}),
        "x-default": await getPathname({locale: routing.defaultLocale, href: "/features"}),
      },
    },
  };
}

export default async function FeaturesPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  return <FeaturesPageClient />;
}
