import type {Metadata} from "next";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {getPathname} from "@/i18n/navigation";
import {routing} from "@/i18n/routing";
import {DashboardLayout} from "@/features/dashboard/ui/dashboard-layout";

type Props = Readonly<{
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "dashboard"});
  const path = await getPathname({locale, href: "/dashboard"});

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({locale: "en", href: "/dashboard"}),
        ru: await getPathname({locale: "ru", href: "/dashboard"}),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/dashboard",
        }),
      },
    },
  };
}

export default async function Layout({children, params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  return <DashboardLayout>{children}</DashboardLayout>;
}
