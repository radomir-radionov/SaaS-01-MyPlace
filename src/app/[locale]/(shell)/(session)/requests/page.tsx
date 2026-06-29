import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { RequestsPrefetchedShell } from "@/domains/business/components/requests-prefetched-shell";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });

  return buildPrivateShellMetadata({
    locale,
    href: "/requests",
    title: t("consumer.requests.metaTitle"),
    description: t("consumer.requests.metaDescription"),
  });
}

export default async function RequestsPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <RequestsPrefetchedShell />;
}
