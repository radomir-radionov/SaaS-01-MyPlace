import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DashboardProfilePageClient } from "@/domains/auth/components/dashboard-profile-page-client";
import { getPathname } from "@/shared/i18n/navigation";
import { routing } from "@/shared/i18n/routing";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const path = await getPathname({ locale, href: "/profile" });

  return {
    title: t("profile.metaTitle"),
    description: t("profile.metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({ locale: "en", href: "/profile" }),
        ru: await getPathname({ locale: "ru", href: "/profile" }),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/profile",
        }),
      },
    },
  };
}

export default async function ProfilePage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <DashboardProfilePageClient />;
}
