import type {Metadata} from "next";
import {getTranslations, setRequestLocale} from "next-intl/server";
import {ShellSettingsPage} from "@/domains/marketing/components/shell-settings-page";
import {buildPrivateShellMetadata} from "@/shared/lib/seo/private-page-metadata";

export const dynamic = "force-dynamic";

type Props = Readonly<{
  params: Promise<{locale: string}>;
}>;

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "dashboard"});

  return buildPrivateShellMetadata({
    locale,
    href: "/settings",
    title: t("settings.title"),
    description: t("settings.preferencesDescription"),
  });
}

export default async function SettingsPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  return <ShellSettingsPage />;
}
