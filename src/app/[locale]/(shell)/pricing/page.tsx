import type {Metadata} from "next";
import {getTranslations, setRequestLocale} from "next-intl/server";

import {PricingAccessGuard} from "@/domains/marketing/components/pricing-access-guard";
import {PricingPageContent} from "@/domains/marketing/components/pricing-page-content";
import {buildLocalizedMetadata} from "@/shared/lib/seo/metadata";

export const dynamic = "force-static";

type PageProps = Readonly<{
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: PageProps): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "pricing"});

  return buildLocalizedMetadata({
    locale,
    href: "/pricing",
    title: t("title"),
    description: t("subtitle"),
  });
}

export default async function PricingPage({params}: PageProps) {
  const {locale} = await params;
  setRequestLocale(locale);

  return (
    <PricingAccessGuard>
      <PricingPageContent locale={locale} />
    </PricingAccessGuard>
  );
}
