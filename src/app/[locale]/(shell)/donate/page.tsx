import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { withLocalePrefix } from "@/shared/i18n/auth-paths";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

export const dynamic = "force-static";

type Props = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "donation" });

  return buildPrivateShellMetadata({
    locale,
    href: "/donate",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function DonateRedirectPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  redirect(withLocalePrefix(locale, "/monetization#support"));
}
