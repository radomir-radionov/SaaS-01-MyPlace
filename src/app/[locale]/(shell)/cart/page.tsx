import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { getPathname } from "@/shared/i18n/navigation";
import { buildPrivateShellMetadata } from "@/shared/lib/seo/private-page-metadata";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });

  return buildPrivateShellMetadata({
    locale,
    href: "/cart",
    title: t("consumer.favorites.metaTitle"),
    description: t("consumer.favorites.metaDescription"),
  });
}

/** Legacy route — cart was renamed to favorites. */
export default async function CartRedirectPage({ params }: PageProps) {
  const { locale } = await params;
  redirect(await getPathname({ locale, href: "/favorites" }));
}
