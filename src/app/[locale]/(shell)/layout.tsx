import type {Metadata} from "next";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {getPathname} from "@/shared/i18n/navigation";
import {routing} from "@/shared/i18n/routing";
import {DashboardLayout} from "@/domains/business/components/dashboard-layout";

export const dynamic = "force-dynamic";

type Props = Readonly<{
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "dashboard"});
  const [path, pathEn, pathRu, pathDefault] = await Promise.all([
    getPathname({locale, href: "/"}),
    getPathname({locale: "en", href: "/"}),
    getPathname({locale: "ru", href: "/"}),
    getPathname({locale: routing.defaultLocale, href: "/"}),
  ]);

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: pathEn,
        ru: pathRu,
        "x-default": pathDefault,
      },
    },
  };
}

export default async function ShellLayout({children, params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  return <DashboardLayout>{children}</DashboardLayout>;
}
