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
    getPathname({locale, href: "/dashboard"}),
    getPathname({locale: "en", href: "/dashboard"}),
    getPathname({locale: "ru", href: "/dashboard"}),
    getPathname({locale: routing.defaultLocale, href: "/dashboard"}),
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

export default async function Layout({children, params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  // Auth for `/dashboard/*` is enforced in `src/proxy.ts` (`updateSession` +
  // `isProtectedPath`). Avoid a second `getUser()` here — it duplicated network
  // latency on every dashboard navigation.

  return <DashboardLayout>{children}</DashboardLayout>;
}
