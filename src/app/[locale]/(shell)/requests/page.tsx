import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ConsumerRequestsPageClient } from "@/domains/business/components/consumer-requests-page-client";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

export const dynamic = "force-dynamic";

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

  return <ConsumerRequestsPageClient />;
}
