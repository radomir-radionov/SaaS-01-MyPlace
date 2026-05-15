import type {Metadata} from "next";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {getPathname} from "@/shared/i18n/navigation";
import {routing} from "@/shared/i18n/routing";
import {ShellSettingsPage} from "@/domains/marketing/components/shell-settings-page";

export const dynamic = "force-dynamic";

type Props = Readonly<{
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "dashboard"});
  const path = await getPathname({locale, href: "/settings"});

  return {
    title: t("settings.title"),
    description: t("settings.preferencesDescription"),
    alternates: {
      canonical: path,
      languages: {
        en: await getPathname({locale: "en", href: "/settings"}),
        ru: await getPathname({locale: "ru", href: "/settings"}),
        "x-default": await getPathname({
          locale: routing.defaultLocale,
          href: "/settings",
        }),
      },
    },
  };
}

export default async function SettingsPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  return <ShellSettingsPage />;
}
