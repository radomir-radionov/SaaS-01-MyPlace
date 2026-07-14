import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PrivacyPolicyPageContent } from "@/domains/marketing/components/privacy-policy-page-content";
import { buildLocalizedMetadata } from "@/shared/lib/seo/metadata";

export const revalidate = 86_400;

type Props = Readonly<{
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>;

function firstSearchParam(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "privacy" });

  return buildLocalizedMetadata({
    locale,
    href: "/privacy",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function PrivacyPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const resolvedSearchParams = await searchParams;
  const consentRequired =
    firstSearchParam(resolvedSearchParams.consent) === "required";

  return (
    <PrivacyPolicyPageContent locale={locale} consentRequired={consentRequired} />
  );
}
