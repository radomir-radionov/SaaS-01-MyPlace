import type {Metadata} from "next";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {AboutPageContent} from "@/domains/marketing/components/about-page-content";
import {buildLocalizedMetadata} from "@/shared/lib/seo/metadata";

/** ISR so canonical/hreflang use the request host in dev (see getMetadataSiteUrl). */
export const revalidate = 86_400;

type Props = Readonly<{
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations({locale, namespace: "about"});

  return buildLocalizedMetadata({
    locale,
    href: "/about",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function AboutPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  return <AboutPageContent />;
}
