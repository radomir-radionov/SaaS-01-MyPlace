import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DashboardPageWorkspaceContent } from "@/domains/business/components/dashboard-page-workspace-content";
import { getPathname } from "@/shared/i18n/navigation";
import { routing } from "@/shared/i18n/routing";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{ locale: string; slug: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const path = await getPathname({ locale, href: "/pages" });

  return {
    title: t("pages.workspace.metaTitle"),
    description: t("pages.workspace.metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({ locale: "en", href: "/pages" }),
        ru: await getPathname({ locale: "ru", href: "/pages" }),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/pages",
        }),
      },
    },
  };
}

export default async function PageWorkspacePage({ params }: PageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  return <DashboardPageWorkspaceContent slug={slug} />;
}
