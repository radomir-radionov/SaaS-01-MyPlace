import type {Metadata} from "next";
import {NextIntlClientProvider} from "next-intl";
import {getMessages, getTranslations, setRequestLocale} from "next-intl/server";
import {hasLocale} from "next-intl";
import {notFound} from "next/navigation";

import {CookieConsentBanner} from "@/domains/marketing/components/cookie-consent-banner";
import {GoogleAnalyticsConsentSync} from "@/domains/marketing/components/google-analytics-consent-sync";
import {ConsentGatedYandexMetrika} from "@/domains/marketing/components/yandex-metrika";
import {routing} from "@/shared/i18n/routing";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({
  params,
}: Readonly<{
  params: Promise<{locale: string}>;
}>): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "home"});

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}>) {
  const {locale} = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages({locale});

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {children}
      <GoogleAnalyticsConsentSync />
      <ConsentGatedYandexMetrika />
      <CookieConsentBanner />
    </NextIntlClientProvider>
  );
}
