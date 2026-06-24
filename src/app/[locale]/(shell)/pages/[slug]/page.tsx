import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DashboardPageWorkspaceContent } from "@/domains/business/components/dashboard-page-workspace-content";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{ locale: string; slug: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });

  return buildPrivateShellMetadata({
    locale,
    href: `/pages/${slug}`,
    title: t("pages.workspace.metaTitle"),
    description: t("pages.workspace.metaDescription"),
  });
}

export default async function PageWorkspacePage({ params }: PageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  return <DashboardPageWorkspaceContent slug={slug} />;
}
