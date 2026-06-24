import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ConsumerFollowingPageClient } from "@/domains/business/components/consumer-following-page-client";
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
    href: "/following",
    title: t("consumer.following.metaTitle"),
    description: t("consumer.following.metaDescription"),
  });
}

export default async function FollowingPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ConsumerFollowingPageClient />;
}
