import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ConsumerFollowingPageClient } from "@/domains/business/components/consumer-following-page-client";
import { getPathname } from "@/shared/i18n/navigation";
import { routing } from "@/shared/i18n/routing";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const path = await getPathname({ locale, href: "/following" });

  return {
    title: t("consumer.following.metaTitle"),
    description: t("consumer.following.metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({ locale: "en", href: "/following" }),
        ru: await getPathname({ locale: "ru", href: "/following" }),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/following",
        }),
      },
    },
  };
}

export default async function FollowingPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ConsumerFollowingPageClient />;
}
