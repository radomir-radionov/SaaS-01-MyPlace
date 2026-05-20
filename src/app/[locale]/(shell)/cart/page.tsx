import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ConsumerCartPageClient } from "@/domains/business/components/consumer-cart-page-client";
import { getPathname } from "@/shared/i18n/navigation";
import { routing } from "@/shared/i18n/routing";

export const dynamic = "force-dynamic";

type PageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  const path = await getPathname({ locale, href: "/cart" });

  return {
    title: t("consumer.cart.metaTitle"),
    description: t("consumer.cart.metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({ locale: "en", href: "/cart" }),
        ru: await getPathname({ locale: "ru", href: "/cart" }),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/cart",
        }),
      },
    },
  };
}

export default async function CartPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ConsumerCartPageClient />;
}
